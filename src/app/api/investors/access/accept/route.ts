export const dynamic = "force-dynamic";
export const revalidate = 0;

import { NextResponse } from "next/server";
import { createHash, randomUUID, timingSafeEqual } from "node:crypto";
import { readDbFresh, writeDb } from "@/lib/db";
import { hashPassword } from "@/lib/auth-utils";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { setSessionCookies } from "@/lib/session";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  let email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const publicUserId = typeof body?.publicUserId === "string" ? body.publicUserId.trim() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  const token = typeof body?.accessToken === "string" ? body.accessToken.trim() : "";
  if ((!email && !/^\d{10}$/.test(publicUserId)) || (email && !/^\S+@\S+\.\S+$/.test(email)) || !token || password.length < 8 || password.length > 256) {
    return NextResponse.json({ error: "معرّف المستثمر ورابط التفعيل وكلمة مرور من 8 أحرف على الأقل مطلوبة" }, { status: 400 });
  }

  const db = await readDbFresh();
  const submittedHash = createHash("sha256").update(token).digest("hex");
  const invite = (db.investorAccessInvites || []).find((item: any) => {
    const stored = String(item.tokenHash || "");
    if (!/^[a-f0-9]{64}$/i.test(stored)) return false;
    const left = Buffer.from(stored, "hex");
    const right = Buffer.from(submittedHash, "hex");
    return left.length === right.length && timingSafeEqual(left, right);
  });
  if (!invite || (email && String(invite.email || "").trim().toLowerCase() !== email) || (publicUserId && String(invite.publicUserId || "") !== publicUserId)) {
    return NextResponse.json({ error: "رابط التفعيل غير صالح أو لا يطابق البريد الإلكتروني" }, { status: 403 });
  }
  if (invite.revokedAt || invite.usedAt || Number(invite.uses || 0) >= 1) {
    return NextResponse.json({ error: "تم إلغاء رابط التفعيل أو استخدامه مسبقاً" }, { status: 410 });
  }
  if (invite.expiresAt && (!Number.isFinite(Date.parse(invite.expiresAt)) || Date.parse(invite.expiresAt) <= Date.now())) {
    return NextResponse.json({ error: "انتهت صلاحية رابط التفعيل. اطلب رابطاً جديداً من المدير" }, { status: 410 });
  }

  const investor = (db.investors || []).find((item: any) => item.id === invite.investorId);
  email = String(investor?.email || invite.email || "").trim().toLowerCase();
  if (!investor || (email && String(investor.email || "").trim().toLowerCase() !== email) || investor.status !== "active" || investor.archived) {
    return NextResponse.json({ error: "حساب المستثمر غير متاح للتفعيل" }, { status: 409 });
  }
  if (investor.accessStatus === "active" || investor.passwordHash || investor.accessActivated === true) {
    return NextResponse.json({ error: "تم تفعيل هذا الحساب بالفعل" }, { status: 409 });
  }

  const now = new Date().toISOString();
  const passwordHash = hashPassword(password);
  // Create the real Auth identity only when the investor activates access.
  // Existing emails (including manager identities) are never silently reused.
  let createdAuthUserId: string | null = null;
  let createdNewAuthUser = false;
  try {
    const admin = getSupabaseAdmin();
    if (investor.supabaseUserId) {
      const { data: updated, error: updateError } = await admin.auth.admin.updateUserById(investor.supabaseUserId, {
        password,
        email_confirm: true,
        app_metadata: { role: "investor" },
        user_metadata: { name: investor.name },
      });
      if (!updateError && updated?.user) {
        createdAuthUserId = updated.user.id;
      } else {
        console.warn("[investor-access-accept] update existing auth user failed, will try create:", updateError);
      }
    }
    if (!createdAuthUserId) {
      const { data: authData, error: authError } = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        app_metadata: { role: "investor" },
        user_metadata: { name: investor.name },
      });
      if (authError || !authData.user) {
        console.error("[investor-access-accept] Supabase Auth create failed:", authError);
        return NextResponse.json({ error: "تعذر إنشاء بيانات الدخول لهذا البريد قد يكون مرتبطا بحساب مصادقة موجود مسبقا. تواصل مع المدير" }, { status: 409 });
      }
      createdAuthUserId = authData.user.id;
      createdNewAuthUser = true;
    }
  } catch (error) {
    console.error("[investor-access-accept] Supabase Auth unavailable:", error);
    return NextResponse.json({ error: "خدمة تسجيل الدخول غير متاحة حاليا. حاول لاحقا" }, { status: 503 });
  }
  investor.passwordHash = passwordHash;
  investor.supabaseUserId = createdAuthUserId;
  investor.accessStatus = "active";
  investor.accessActivated = true;
  investor.accessActivatedAt = now;
  investor.lastActivity = "تم تفعيل الدخول";
  invite.usedAt = now;
  invite.uses = 1;
  db.auditLog = db.auditLog || [];
  db.auditLog.push({
    id: `AUD-${randomUUID()}`, timestamp: now, actor: email, actorRole: "investor",
    action: "تفعيل دخول المستثمر", entityId: investor.id, entityName: investor.name,
    details: "تم تعيين كلمة المرور للحساب الاستثماري الموجود دون إنشاء حساب أو محفظة جديدة.",
  });

  try { await writeDb(db); }
  catch (error) {
    console.error("[investor-access-accept] write failed:", error);
    if (createdNewAuthUser && createdAuthUserId) {
      try {
        const { error: rollbackError } = await getSupabaseAdmin().auth.admin.deleteUser(createdAuthUserId);
        if (rollbackError) console.error("[investor-access-accept] Auth rollback failed:", rollbackError);
      } catch (rollbackError) {
        console.error("[investor-access-accept] Auth rollback failed:", rollbackError);
      }
    }
    return NextResponse.json({ error: "تعذر حفظ تفعيل الحساب. لم يتم إكمال العملية؛ أعد المحاولة" }, { status: 409 });
  }

  const response = NextResponse.json({ ok: true, redirect: "/portal/dashboard", publicUserId: investor.publicUserId }, { headers: { "Cache-Control": "no-store" } });
  setSessionCookies(response, { email, role: "investor", name: investor.name });
  return response;
}
