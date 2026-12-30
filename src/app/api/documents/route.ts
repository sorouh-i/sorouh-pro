export const dynamic = "force-dynamic";
export const revalidate = 0;

import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";
import { validateUpload } from "@/lib/file-validation";
import fs from "node:fs";
import path from "node:path";

const MAX_DOCUMENT_BYTES = 15 * 1024 * 1024;
const uploadsDir = path.join(process.cwd(), "public", "uploads");

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role === "manager" && !(await hasPermission(user, "documents", "view"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const db = await readDb();
  const allDocs = db.documents || [];
  if (user.role === "manager") {
    return NextResponse.json({
      documents: allDocs.filter((doc: any) => doc.archived !== true),
      archivedDocuments: allDocs.filter((doc: any) => doc.archived === true),
    }, { headers: { "Cache-Control": "no-store" } });
  }
  const investor = (db.investors || []).find((item: any) => String(item.email || "").toLowerCase() === user.email);
  if (!investor) return NextResponse.json({ documents: [] });
  const visible = allDocs.filter((doc: any) => doc.archived !== true && (doc.audience === "all" || (doc.investorIds || []).includes(investor.id)));
  return NextResponse.json({ documents: visible }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "manager" || !(await hasPermission(user, "documents", "create"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const formData = await req.formData();
  const file = formData.get("file");
  const titleValue = formData.get("title");
  const audienceValue = formData.get("audience");
  if (!(file instanceof File) || typeof titleValue !== "string" || !titleValue.trim()) {
    return NextResponse.json({ error: "الملف والعنوان مطلوبان" }, { status: 400 });
  }
  if (file.size <= 0 || file.size > MAX_DOCUMENT_BYTES) {
    return NextResponse.json({ error: "حجم الملف يجب ألا يتجاوز 15 ميجابايت" }, { status: 413 });
  }
  const audience = audienceValue === "specific" ? "specific" : audienceValue === "all" || !audienceValue ? "all" : null;
  if (!audience) return NextResponse.json({ error: "نوع الجمهور غير صالح" }, { status: 400 });

  let investorIds: string[] = [];
  if (audience === "specific") {
    try {
      const raw = formData.get("investorIds");
      const parsed = typeof raw === "string" ? JSON.parse(raw) : null;
      if (!Array.isArray(parsed) || parsed.length === 0 || parsed.some((id) => typeof id !== "string")) throw new Error("invalid");
      investorIds = [...new Set(parsed)];
    } catch {
      return NextResponse.json({ error: "اختر مستثمراً واحداً على الأقل للمشاركة المحددة" }, { status: 400 });
    }
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const validated = validateUpload(buffer, file.name, file.type, "document");
  if (!validated) return NextResponse.json({ error: "نوع الملف غير مدعوم أو محتواه لا يطابق امتداده" }, { status: 415 });

  const db = await readDb();
  if (audience === "specific") {
    const knownIds = new Set((db.investors || []).map((item: any) => item.id));
    if (investorIds.some((id) => !knownIds.has(id))) return NextResponse.json({ error: "قائمة المستثمرين تحتوي على حساب غير موجود" }, { status: 400 });
  }

  await fs.promises.mkdir(uploadsDir, { recursive: true });
  const id = `DOC-${randomUUID()}`;
  const safeName = `${id}.${validated.extension}`;
  const diskPath = path.join(uploadsDir, safeName);
  await fs.promises.writeFile(diskPath, buffer, { flag: "wx" });

  const newDoc = {
    id,
    title: titleValue.trim().slice(0, 160),
    fileName: file.name.slice(0, 255),
    fileUrl: `/uploads/${safeName}`,
    uploadedAt: new Date().toISOString(),
    uploadedBy: user.email,
    size: file.size,
    contentType: validated.contentType,
    audience,
    investorIds,
  };
  db.documents = [...(db.documents || []), newDoc];
  try {
    await writeDb(db);
  } catch (error) {
    await fs.promises.unlink(diskPath).catch(() => undefined);
    console.error("[documents][POST] Database write failed:", error);
    return NextResponse.json({ error: "تعذر حفظ بيانات المستند؛ لم يتم إكمال الرفع" }, { status: 503 });
  }

  return NextResponse.json({ ok: true, document: newDoc }, { headers: { "Cache-Control": "no-store" } });
}
