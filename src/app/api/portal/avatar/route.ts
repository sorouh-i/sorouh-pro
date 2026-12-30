import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";

export const dynamic = "force-dynamic";
export const revalidate = 0;

/* ═════════ GET — استرجاع صورة المستخدم الحالي ═════════ */
export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!(await hasPermission(user, "settings", "view"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const db = await readDb();
  const record = user.role === "manager"
    ? ((db.investors || []).find((i: any) => (i.email || "").toLowerCase() === (user.email || "").toLowerCase()) || db.managerProfiles?.[String(user.email || "").toLowerCase()])
    : (db.investors || []).find((i: any) => (i.email || "").toLowerCase() === (user.email || "").toLowerCase());

  return NextResponse.json(
    { avatar: record?.avatar || null },
    { headers: { "Cache-Control": "no-store" } }
  );
}

/* ═════════ POST — حفظ صورة المستخدم (كما هو) ═════════ */
export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!(await hasPermission(user, "settings", "update"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json().catch(() => ({}));
  const { avatar } = body;

  if (typeof avatar !== "string" || !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(avatar)) {
    return NextResponse.json({ error: "صيغة الصورة غير مدعومة. استخدم PNG أو JPEG أو WebP" }, { status: 400 });
  }

  if (avatar.length > 700 * 1024) {
    return NextResponse.json(
      { error: "حجم الصورة كبير جداً (حد أقصى ~500KB)" },
      { status: 413 }
    );
  }

  const db = await readDb();
  const userRecord = user.role === "manager"
    ? ((db.investors || []).find((i: any) => (i.email || "").toLowerCase() === (user.email || "").toLowerCase()) ||
      (db.managerProfiles = db.managerProfiles || {}, db.managerProfiles[String(user.email || "").toLowerCase()] ||= {
        id: `MANAGER-${String(user.email || "").toLowerCase()}`,
        name: String(user.email || "manager").split("@")[0], email: String(user.email || "").toLowerCase(),
        phone: "", bio: "", jobTitle: "مدير النظام", twoFAEnabled: false,
      }))
    : (db.investors || []).find((i: any) => (i.email || "").toLowerCase() === (user.email || "").toLowerCase());

  if (!userRecord) {
    return NextResponse.json({ error: "لم يتم العثور على سجل الحساب المعتمد" }, { status: 404 });
  }
  // Verify the decoded signature rather than trusting the client MIME label.
  const base64 = avatar.slice(avatar.indexOf(",") + 1);
  const bytes = Buffer.from(base64, "base64");
  const isPng = bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  const isJpeg = bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const isWebp = bytes.length >= 12 && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP";
  if (!(isPng || isJpeg || isWebp)) {
    return NextResponse.json({ error: "محتوى الملف لا يطابق صورة PNG أو JPEG أو WebP صالحة" }, { status: 400 });
  }
  userRecord.avatar = avatar;
  await writeDb(db);
  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}