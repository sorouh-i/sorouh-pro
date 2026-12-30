export const dynamic = "force-dynamic";
export const revalidate = 0;

import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";
import { sanitizePreferences } from "@/lib/notification-preferences";

function identity(user: any) {
  const email = String(user?.email || "").trim().toLowerCase();
  if (!email) return null;
  return `${String(user.role || "investor")}:${email}`;
}

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!(await hasPermission(user, "settings", "view"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const key = identity(user);
  if (!key) return NextResponse.json({ error: "تعذر تحديد الحساب" }, { status: 400 });
  const db = await readDb();
  const stored = db.userPreferences?.[key];
  return NextResponse.json({ preferences: sanitizePreferences({}, stored || {}), configured: !!stored, scope: key }, {
    headers: { "Cache-Control": "no-store" },
  });
}

export async function PATCH(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!(await hasPermission(user, "settings", "update"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const key = identity(user);
  if (!key) return NextResponse.json({ error: "تعذر تحديد الحساب" }, { status: 400 });
  const body = await req.json().catch(() => null);
  if (body?.scope && body.scope !== key) {
    return NextResponse.json({ error: "تغير الحساب الحالي؛ أعد تحميل الصفحة قبل حفظ التفضيلات" }, { status: 409 });
  }
  if (!body || typeof body !== "object" || Array.isArray(body) || !body.preferences || typeof body.preferences !== "object" || Array.isArray(body.preferences)) {
    return NextResponse.json({ error: "بيانات التفضيلات غير صالحة" }, { status: 400 });
  }

  // Retry a small number of optimistic-write conflicts without overwriting another request.
  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const db = await readDb();
      db.userPreferences = db.userPreferences || {};
      db.userPreferences[key] = sanitizePreferences(body.preferences, db.userPreferences[key] || {});
      await writeDb(db);
      return NextResponse.json({ ok: true, preferences: db.userPreferences[key] }, {
        headers: { "Cache-Control": "no-store" },
      });
    } catch (error) {
      lastError = error;
      if (!(error instanceof Error) || !error.message.includes("DB write conflict")) break;
    }
  }
  return NextResponse.json({ error: lastError instanceof Error ? lastError.message : "تعذر حفظ التفضيلات" }, { status: 409 });
}
