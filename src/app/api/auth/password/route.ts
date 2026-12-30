export const dynamic = "force-dynamic";
export const revalidate = 0;

import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/auth-utils";
import { getSessionUser } from "@/lib/session";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { randomUUID } from "node:crypto";

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const currentPassword = typeof body?.currentPassword === "string" ? body.currentPassword : "";
  const newPassword = typeof body?.newPassword === "string" && body.newPassword ? body.newPassword : null;
  if (!currentPassword) return NextResponse.json({ error: "كلمة المرور الحالية مطلوبة" }, { status: 400 });
  if (newPassword && (newPassword.length < 6 || newPassword.length > 256)) {
    return NextResponse.json({ error: "كلمة المرور الجديدة يجب أن تكون بين 6 و256 حرفاً" }, { status: 400 });
  }
  if (newPassword && newPassword === currentPassword) {
    return NextResponse.json({ error: "اختر كلمة مرور جديدة مختلفة عن الحالية" }, { status: 400 });
  }

  const db = await readDb();
  const record = (db.investors || []).find(
    (item: any) => String(item.email || "").toLowerCase() === user.email.toLowerCase()
  );
  if (!record) return NextResponse.json({ error: "لا يوجد سجل حساب معتمد" }, { status: 404 });

  // Re-authenticate against Supabase whenever the current session is backed by
  // Supabase. This avoids accepting an arbitrary password when no legacy hash exists.
  if (user.source === "supabase" && user.supabaseId) {
    try {
      const supabase = await createClient();
      const { error } = await supabase.auth.signInWithPassword({ email: user.email, password: currentPassword });
      if (error) return NextResponse.json({ error: "كلمة المرور الحالية غير صحيحة" }, { status: 401 });
    } catch (error) {
      console.error("[password] Re-authentication failed:", error);
      return NextResponse.json({ error: "تعذر التحقق من كلمة المرور الحالية" }, { status: 503 });
    }
  } else if (record.passwordHash) {
    if (!verifyPassword(currentPassword, record.passwordHash)) {
      return NextResponse.json({ error: "كلمة المرور الحالية غير صحيحة" }, { status: 401 });
    }
  } else {
    return NextResponse.json({ error: "لا يمكن التحقق من كلمة المرور لهذا الحساب. أعد تسجيل الدخول ثم حاول مجدداً." }, { status: 409 });
  }

  if (!newPassword) return NextResponse.json({ ok: true });

  const supabaseId = user.source === "supabase" ? user.supabaseId : record.supabaseUserId;
  if (supabaseId) {
    try {
      const { error } = await getSupabaseAdmin().auth.admin.updateUserById(supabaseId, { password: newPassword });
      if (error) {
        console.error("[password] Supabase password update failed:", error.message);
        return NextResponse.json({ error: "تعذر تحديث كلمة المرور في نظام المصادقة" }, { status: 502 });
      }
    } catch (error) {
      console.error("[password] Supabase password update exception:", error);
      return NextResponse.json({ error: "تعذر الاتصال بنظام المصادقة" }, { status: 503 });
    }
  }

  record.passwordHash = hashPassword(newPassword);
  if (supabaseId) record.supabaseUserId = supabaseId;
  record.lastActivity = "الآن";
  db.auditLog = db.auditLog || [];
  db.auditLog.push({
    id: `AUD-${randomUUID()}`,
    timestamp: new Date().toISOString(),
    actor: record.name || user.email,
    actorRole: user.role,
    action: "تغيير كلمة المرور",
    entityId: record.id,
    entityName: record.name,
    details: "تم تغيير كلمة المرور بعد التحقق من كلمة المرور الحالية",
  });

  try {
    await writeDb(db);
  } catch (error) {
    console.error("[password] DB audit/hash persistence failed after auth update:", error);
    return NextResponse.json({ error: "تم تحديث كلمة المرور في المصادقة، لكن تعذر حفظ سجل التغيير. أعد تحميل الصفحة وتواصل مع الدعم إذا تعذر الدخول." }, { status: 503 });
  }
  return NextResponse.json({ ok: true });
}
