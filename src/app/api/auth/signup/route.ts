import { setSessionCookies } from "@/lib/session";
import { randomUUID, createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { getRoleFromEmail, hashPassword } from "@/lib/auth-utils";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { resolveSignupAuthUser } from "@/lib/signup-auth-verification";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const name =
    typeof body?.name === "string" ? body.name.trim().slice(0, 120) : "";
  const email =
    typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  const inviteToken =
    typeof body?.inviteToken === "string" ? body.inviteToken.trim() : "";
  const supabaseUserId = typeof body?.supabaseUserId === "string" ? body.supabaseUserId.trim() : "";

  if (!name || !email || !password) {
    return NextResponse.json({ error: "كل الحقول مطلوبة" }, { status: 400 });
  }
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    return NextResponse.json(
      { error: "البريد الإلكتروني غير صالح" },
      { status: 400 }
    );
  }
  if (password.length < 6 || password.length > 256) {
    return NextResponse.json(
      { error: "كلمة المرور يجب أن تكون بين 6 و256 حرفاً" },
      { status: 400 }
    );
  }

  const role = getRoleFromEmail(email);
  if (role !== "investor") {
    return NextResponse.json(
      { error: "لا يمكن إنشاء حساب مدير من خلال التسجيل العام." },
      { status: 403 }
    );
  }

  let db;
  try {
    db = await readDb();
  } catch (error) {
    console.error("[auth/signup] Database read failed:", error);
    return NextResponse.json(
      { error: "تعذر الاتصال بقاعدة البيانات. حاول مرة أخرى." },
      { status: 503 }
    );
  }

  const exists = (db.investors || []).some(
    (item: any) => String(item.email || "").toLowerCase() === email
  );
  if (exists) {
    return NextResponse.json(
      { error: "هذا البريد مسجل بالفعل" },
      { status: 409 }
    );
  }

  db.pendingSignups = db.pendingSignups || [];
  const pendingIndex = db.pendingSignups.findIndex(
    (item: any) => String(item.email || "").toLowerCase() === email
  );

  if (inviteToken) {
    const inviteIndex = db.pendingSignups.findIndex(
      (item: any) =>
        String(item.inviteToken || "") === inviteToken &&
        String(item.email || "").toLowerCase() === email
    );
    if (inviteIndex < 0) {
      return NextResponse.json(
        { error: "رابط الدعوة غير صالح أو لا يطابق البريد الإلكتروني" },
        { status: 403 }
      );
    }
    const invite = db.pendingSignups[inviteIndex];
    if (invite.revokedAt || (Number(invite.uses || 0) >= Number(invite.maxUses || 1))) return NextResponse.json({ error: "تم إلغاء الدعوة أو استخدامها مسبقاً" }, { status: 410 });
    if (invite.expiresAt && Date.parse(invite.expiresAt) <= Date.now()) {
      return NextResponse.json(
        { error: "انتهت صلاحية الدعوة. اطلب دعوة جديدة من الإدارة." },
        { status: 410 }
      );
    }
    invite.name = name;
    invite.passwordHash = hashPassword(password);
    invite.acceptedAt = new Date().toISOString();
    invite.invited = true;
  } else {
    if (pendingIndex >= 0) {
      return NextResponse.json(
        {
          error:
            "هذا البريد مسجل بالفعل أو قيد المراجعة. استخدم رابط الدعوة إن كان لديك واحد.",
        },
        { status: 409 }
      );
    }
    if (!supabaseUserId) return NextResponse.json({ error: "تعذر ربط حساب المصادقة. أعد التسجيل من صفحة إنشاء الحساب." }, { status: 400 });
    let authUser;
    try {
      authUser = await resolveSignupAuthUser(getSupabaseAdmin().auth.admin, supabaseUserId, email);
    } catch (error) {
      console.error("[auth/signup] Supabase Auth identity lookup failed:", error);
      return NextResponse.json({ error: "تعذر التحقق من حساب Supabase. حاول مرة أخرى." }, { status: 503 });
    }
    if (!authUser || String(authUser.email || "").trim().toLowerCase() !== email) {
      return NextResponse.json({ error: "لم يتم العثور على حساب المصادقة المطابق لهذا البريد." }, { status: 403 });
    }
    if (authUser.email_confirmed_at) {
      return NextResponse.json({ error: "هذا البريد مؤكد بالفعل؛ استخدم تسجيل الدخول أو تواصل مع الإدارة." }, { status: 409 });
    }
    db.pendingSignups.push({
      id: `REQ-${randomUUID()}`,
      name,
      email,
      passwordHash: hashPassword(password),
      supabaseUserId: authUser.id,
      emailVerificationPending: true,
      emailVerified: false,
      date: new Date().toISOString(),
    });
  }

  try {
    await writeDb(db);
  } catch (error) {
    console.error("[auth/signup] Database write failed:", error);
    return NextResponse.json(
      {
        error:
          "تعذر حفظ بيانات التسجيل. لم يتم إنشاء الحساب. حاول مرة أخرى.",
      },
      { status: 503 }
    );
  }

  if (!inviteToken) {
    return NextResponse.json({
      ok: true,
      emailVerificationRequired: true,
      redirect: `/signup/check-email?email=${encodeURIComponent(email)}`,
      role,
      pendingApproval: true,
    }, { headers: { "Cache-Control": "no-store" } });
  }

  // Invitation acceptance retains the existing direct-activation path.
  const res = NextResponse.json({ ok: true, redirect: "/portal/dashboard", role, pendingApproval: true });
  setSessionCookies(res, { email, role, name });
  return res;
}