export const dynamic = "force-dynamic";
export const revalidate = 0;

import { createHash, randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";
import { validateUpload } from "@/lib/file-validation";
import fs from "node:fs";
import path from "node:path";

const MAX_KYC_BYTES = 10 * 1024 * 1024;
const kycDir = path.join(process.cwd(), "public", "kyc");
const ALLOWED_DOC_TYPES = new Set(["national_id", "passport", "proof_of_address", "other"]);

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "investor") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  if (!(await hasPermission(user, "kyc", "create"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const formData = await req.formData();
  const file = formData.get("file");
  const typeValue = formData.get("type");
  if (typeValue !== null && (typeof typeValue !== "string" || !ALLOWED_DOC_TYPES.has(typeValue))) {
    return NextResponse.json({ error: "نوع وثيقة الهوية غير مدعوم" }, { status: 400 });
  }
  const docType = typeof typeValue === "string" ? typeValue : "national_id";
  if (!(file instanceof File)) return NextResponse.json({ error: "الملف مطلوب" }, { status: 400 });
  if (file.size <= 0 || file.size > MAX_KYC_BYTES) return NextResponse.json({ error: "حجم وثيقة الهوية يجب ألا يتجاوز 10 ميجابايت" }, { status: 413 });

  const buffer = Buffer.from(await file.arrayBuffer());
  const validated = validateUpload(buffer, file.name, file.type, "kyc");
  if (!validated) return NextResponse.json({ error: "يُسمح فقط بملفات PDF وJPG وPNG وWEBP الصحيحة" }, { status: 415 });
  const fileHash = createHash("sha256").update(buffer).digest("hex");

  const db = await readDb();
  const investor = (db.investors || []).find((item: any) => String(item.email || "").toLowerCase() === user.email);
  if (!investor) return NextResponse.json({ error: "المستثمر غير موجود" }, { status: 404 });
  const duplicate = (db.kycDocuments || []).find((item: any) => item.investorId === investor.id && item.fileHash === fileHash && item.status === "pending");
  if (duplicate) return NextResponse.json({ error: "هذه الوثيقة مرفوعة بالفعل وبتانتظار المراجعة" }, { status: 409 });

  await fs.promises.mkdir(kycDir, { recursive: true });
  const id = `KYC-${randomUUID()}`;
  const safeName = `${investor.id}-${id}.${validated.extension}`;
  const diskPath = path.join(kycDir, safeName);
  await fs.promises.writeFile(diskPath, buffer, { flag: "wx" });

  const newKyc = {
    id,
    investorId: investor.id,
    type: docType,
    fileName: file.name.slice(0, 255),
    fileUrl: `/kyc/${safeName}`,
    uploadedAt: new Date().toISOString(),
    status: "pending",
    size: file.size,
    contentType: validated.contentType,
    fileHash,
  };

  db.kycDocuments = [...(db.kycDocuments || []), newKyc];
  investor.kycStatus = "pending";
  try {
    await writeDb(db);
  } catch (error) {
    await fs.promises.unlink(diskPath).catch(() => undefined);
    console.error("[kyc/upload][POST] Database write failed:", error);
    return NextResponse.json({ error: "تعذر حفظ بيانات الوثيقة؛ لم يتم إكمال الرفع" }, { status: 503 });
  }

  return NextResponse.json({ ok: true, kyc: newKyc }, { headers: { "Cache-Control": "no-store" } });
}

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "investor") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  if (!(await hasPermission(user, "kyc", "view"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const db = await readDb();
  const investor = (db.investors || []).find((item: any) => String(item.email || "").toLowerCase() === user.email);
  if (!investor) return NextResponse.json({ kycDocuments: [] });
  const docs = (db.kycDocuments || []).filter((item: any) => item.investorId === investor.id);
  return NextResponse.json({ kycDocuments: docs }, { headers: { "Cache-Control": "no-store" } });
}
