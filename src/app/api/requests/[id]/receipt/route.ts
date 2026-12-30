import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";
import { readDbStrict, mutateDb } from "@/lib/db";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { validateUpload } from "@/lib/file-validation";
import { appendRequestNotification } from "@/lib/request-notifications";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

const BUCKET = "private-receipts";
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const SIGNED_URL_SECONDS = 60;
const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];

function jsonError(message: string, status: number) {
  return NextResponse.json(
    { error: message },
    { status, headers: { "Cache-Control": "no-store" } }
  );
}

function isOwner(user: any, request: any, investor: any) {
  if (user.investorId) {
    return String(request?.investorId || "") === String(user.investorId);
  }

  return (
    String(investor?.email || "").trim().toLowerCase() ===
    String(user.email || "").trim().toLowerCase()
  );
}

async function ensurePrivateBucket() {
  const storage = getSupabaseAdmin().storage;
  const { data, error } = await storage.listBuckets();

  if (error) throw error;

  const existing = (data || []).find((bucket) => bucket.name === BUCKET);

  if (existing) {
    if (existing.public) {
      throw new Error("مخزن الإيصالات موجود لكنه غير خاص.");
    }
    return;
  }

  const { error: createError } = await storage.createBucket(BUCKET, {
    public: false,
    fileSizeLimit: MAX_FILE_SIZE,
    allowedMimeTypes: ALLOWED_MIME_TYPES,
  });

  if (createError && !/already exists/i.test(createError.message || "")) {
    throw createError;
  }

  const { data: verified, error: verifyError } = await storage.listBuckets();
  if (verifyError) throw verifyError;

  const created = (verified || []).find((bucket) => bucket.name === BUCKET);
  if (!created || created.public) {
    throw new Error("تعذر التأكد من خصوصية مخزن الإيصالات.");
  }
}

async function loadAuthorizedRequest(id: string, user: any) {
  const db = await readDbStrict();
  const request = (db.requests || []).find((item: any) => item.id === id);

  if (!request) {
    return { error: jsonError("الطلب غير موجود.", 404) } as const;
  }

  if (request.type !== "deposit") {
    return { error: jsonError("الإيصالات متاحة لطلبات الإيداع فقط.", 409) } as const;
  }

  const investor = (db.investors || []).find(
    (item: any) => item.id === request.investorId
  );

  if (user.role === "manager") {
    if (!(await hasPermission(user, "requests", "view"))) {
      return { error: jsonError("ليس لديك صلاحية عرض الطلبات.", 403) } as const;
    }
  } else if (!isOwner(user, request, investor)) {
    return { error: jsonError("لا تملك صلاحية الوصول إلى هذا الطلب.", 403) } as const;
  }

  return { request, investor } as const;
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();

  if (!user) return jsonError("يجب تسجيل الدخول أولاً.", 401);
  if (user.role !== "investor") {
    return jsonError("رفع الإيصال متاح لصاحب الطلب فقط.", 403);
  }

  if (!(await hasPermission(user, "requests", "view"))) {
    return jsonError("ليس لديك صلاحية الوصول إلى الطلبات.", 403);
  }

  const { id } = await params;

  let authorized;
  try {
    authorized = await loadAuthorizedRequest(id, user);
  } catch (error) {
    console.error("[receipt][POST] Authorization read failed:", error);
    return jsonError("تعذر التحقق من الطلب حالياً.", 503);
  }

  if ("error" in authorized) return authorized.error;

  if (!["approved", "executed"].includes(authorized.request.status)) {
    return jsonError("يمكن رفع الإيصال بعد اعتماد طلب الإيداع فقط.", 409);
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return jsonError("تعذر قراءة الملف المرسل.", 400);
  }

  const file = formData.get("file");

  if (!(file instanceof File)) {
    return jsonError("يرجى اختيار صورة الإيصال.", 400);
  }

  if (file.size <= 0 || file.size > MAX_FILE_SIZE) {
    return jsonError("حجم الصورة يجب ألا يتجاوز 10 ميجابايت.", 413);
  }

  if (!ALLOWED_MIME_TYPES.includes(file.type)) {
    return jsonError("الصيغ المسموحة: JPG وPNG وWEBP فقط.", 415);
  }

  let buffer: Buffer;
  try {
    buffer = Buffer.from(await file.arrayBuffer());
  } catch {
    return jsonError("تعذرت قراءة صورة الإيصال.", 400);
  }

  const validated = validateUpload(
    buffer,
    file.name,
    file.type,
    "receipt"
  );

  if (!validated) {
    return jsonError("تعذر التحقق من صورة الإيصال.", 415);
  }

  const storagePath = `${id}/${randomUUID()}.${validated.extension}`;
  const uploadedAt = new Date().toISOString();

  try {
    await ensurePrivateBucket();

    const { error: uploadError } = await getSupabaseAdmin()
      .storage
      .from(BUCKET)
      .upload(storagePath, buffer, {
        contentType: validated.contentType,
        upsert: false,
      });

    if (uploadError) throw uploadError;
  } catch (error) {
    console.error("[receipt][POST] Private upload failed:", error);
    return jsonError("تعذر رفع الإيصال إلى التخزين الآمن.", 503);
  }

  const receipt = {
    path: storagePath,
    status: "submitted",
    uploadedAt,
    uploadedBy: user.investorId || user.email,
    fileName: file.name.slice(0, 180),
    contentType: validated.contentType,
    size: file.size,
  };

  try {
    await mutateDb((fresh) => {
      const current = (fresh.requests || []).find(
        (item: any) => item.id === id
      );

      if (!current || current.type !== "deposit") {
        throw new Error("RECEIPT_REQUEST_NOT_FOUND");
      }

      const investor = (fresh.investors || []).find(
        (item: any) => item.id === current.investorId
      );

      if (!isOwner(user, current, investor)) {
        throw new Error("RECEIPT_FORBIDDEN");
      }

      if (!["approved", "executed"].includes(current.status)) {
        throw new Error("RECEIPT_REQUEST_NOT_APPROVED");
      }

      // تحديث بيانات الإيصال فقط؛ لا نغيّر الحالة المالية أو الأرصدة.
      current.receipt = receipt;

      appendRequestNotification(
        fresh,
        {
          ...current,
          investorName: investor?.name || current.investorName || "مستثمر",
        },
        "manager",
        `receipt-${receipt.uploadedAt}`,
        "تم استلام إيصال إيداع",
        `${investor?.name || current.investorName || "مستثمر"} - ${receipt.fileName}`,
        `/app/approvals/${id}`,
        receipt.uploadedAt
      );
    });
  } catch (error) {
    try {
      await getSupabaseAdmin().storage.from(BUCKET).remove([storagePath]);
    } catch (cleanupError) {
      console.error("[receipt][POST] Uploaded object cleanup failed:", cleanupError);
    }

    const code = error instanceof Error ? error.message : "";

    if (code === "RECEIPT_REQUEST_NOT_FOUND") {
      return jsonError("الطلب لم يعد متاحاً.", 404);
    }
    if (code === "RECEIPT_FORBIDDEN") {
      return jsonError("لا تملك صلاحية الوصول إلى هذا الطلب.", 403);
    }
    if (code === "RECEIPT_REQUEST_NOT_APPROVED") {
      return jsonError("حالة الطلب لا تسمح برفع الإيصال.", 409);
    }

    console.error("[receipt][POST] Database update failed:", error);
    return jsonError("تم رفض حفظ بيانات الإيصال. حاول مرة أخرى.", 503);
  }

  return NextResponse.json(
    {
      ok: true,
      receipt: {
        status: receipt.status,
        uploadedAt: receipt.uploadedAt,
        fileName: receipt.fileName,
        contentType: receipt.contentType,
        size: receipt.size,
      },
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();

  if (!user) return jsonError("يجب تسجيل الدخول أولاً.", 401);

  if (!(await hasPermission(user, "requests", "view"))) {
    return jsonError("ليس لديك صلاحية عرض الطلبات.", 403);
  }

  const { id } = await params;

  let authorized;
  try {
    authorized = await loadAuthorizedRequest(id, user);
  } catch (error) {
    console.error("[receipt][GET] Authorization read failed:", error);
    return jsonError("تعذر التحقق من الطلب حالياً.", 503);
  }

  if ("error" in authorized) return authorized.error;

  const receipt = authorized.request.receipt;

  if (!receipt?.path || receipt.status !== "submitted") {
    return jsonError("لا يوجد إيصال مرفق بهذا الطلب.", 404);
  }

  try {
    const { data, error } = await getSupabaseAdmin()
      .storage
      .from(BUCKET)
      .createSignedUrl(receipt.path, SIGNED_URL_SECONDS);

    if (error || !data?.signedUrl) {
      throw error || new Error("Signed URL was not returned.");
    }

    return NextResponse.json(
      {
        ok: true,
        url: data.signedUrl,
        receipt: {
          status: receipt.status,
          uploadedAt: receipt.uploadedAt,
          fileName: receipt.fileName,
          contentType: receipt.contentType,
          size: receipt.size,
        },
        expiresIn: SIGNED_URL_SECONDS,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("[receipt][GET] Signed URL creation failed:", error);
    return jsonError("تعذر إنشاء رابط عرض الإيصال.", 503);
  }
}
