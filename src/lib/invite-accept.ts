import type { Invite } from "./invite-store";

/**
 * أنشئ أو طبّق حسابًا للعضو المدعو.
 * استبدل الجسم باستدعاء مخزن المستخدمين الحقيقي عندك.
 * المطلوب: بعد التنفيذ يكون العضو موجودًا في نظام المصادقة مع الصلاحيات المطبقة.
 */
export async function provisionUser(invite: Invite): Promise<void> {
  // TODO: wire to your real user store.
  // مثال شائع: POST داخلي إلى جدول users + جدول permissions.
  const base = process.env.NEXTAUTH_URL || process.env.APP_URL || "http://localhost:3000";
  const res = await fetch(`${base}/api/permissions`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", "x-invite-bypass": process.env.INVITE_BYPASS_SECRET ?? "" },
    body: JSON.stringify({
      email: invite.email,
      targetType: invite.accountType,
      permissions: invite.permissions,
      name: invite.name,
      invited: true,
    }),
  });
  if (!res.ok) {
    const d = await res.json().catch(() => ({}));
    throw new Error(d.error || "تعذر تهيئة حساب العضو");
  }
}

/**
 * أنشئ جلسة دخول للعضو وأعد ترويسة Set-Cookie الجاهزة.
 * استبدل هذا بمنطق الجلسة الحقيقي عندك (نفس الـ cookie الذي تقرأه middleware).
 */
export async function createSessionCookie(email: string): Promise<string> {
  const { SignJWT } = await import("jose");
  const secret = new TextEncoder().encode(process.env.AUTH_SECRET || "change-me");
  const jwt = await new SignJWT({ sub: email, email })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret);

  const cookieName = process.env.AUTH_COOKIE_NAME || "auth-token";
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${cookieName}=${jwt}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${7*24*3600}${secure}`;
}