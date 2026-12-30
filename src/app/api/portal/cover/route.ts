import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!(await hasPermission(user, "settings", "update"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json().catch(() => null);
  const coverImage = body && typeof body === "object" && !Array.isArray(body) ? body.coverImage : null;
  if (typeof coverImage !== "string" || !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(coverImage)) {
    return NextResponse.json({ error: "صيغة صورة الغلاف غير مدعومة. استخدم PNG أو JPEG أو WebP" }, { status: 400 });
  }
  if (coverImage.length > 980 * 1024) return NextResponse.json({ error: "حجم صورة الغلاف كبير جداً (الحد الأقصى 700KB)" }, { status: 413 });

  const bytes = Buffer.from(coverImage.slice(coverImage.indexOf(",") + 1), "base64");
  const isPng = bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  const isJpeg = bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const isWebp = bytes.length >= 12 && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP";
  if (!(isPng || isJpeg || isWebp)) return NextResponse.json({ error: "محتوى الملف لا يطابق صورة صالحة" }, { status: 400 });

  const db = await readDb();
  const email = String(user.email || "").toLowerCase();
  const record = user.role === "manager"
    ? ((db.investors || []).find((i: any) => String(i.email || "").toLowerCase() === email) ||
      (db.managerProfiles = db.managerProfiles || {}, db.managerProfiles[email] ||= {
        id: `MANAGER-${email}`, name: email.split("@")[0], email,
        phone: "", bio: "", jobTitle: "مدير النظام", twoFAEnabled: false,
      }))
    : (db.investors || []).find((i: any) => String(i.email || "").toLowerCase() === email);
  if (!record) return NextResponse.json({ error: "لم يتم العثور على سجل الحساب المعتمد" }, { status: 404 });
  record.coverImage = coverImage;
  await writeDb(db);
  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
