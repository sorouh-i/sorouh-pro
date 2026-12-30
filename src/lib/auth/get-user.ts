import { createClient } from "@/lib/supabase/server";
import { isConfiguredManagerEmail } from "@/lib/auth-utils";
import { readDbStrict } from "@/lib/db";

export type AppUser = {
  email: string;
  role: "investor" | "manager";
  supabaseId?: string;
  source: "supabase";
};

function resolveTrustedRole(
  appRole: unknown,
  email: string,
  activeManagerProfile: boolean
): "investor" | "manager" {
  if (isConfiguredManagerEmail(email) || activeManagerProfile) return "manager";
  if (appRole === "investor" || appRole === "manager") return appRole;
  return "investor";
}

/**
 * Returns only a verified Supabase Auth identity.
 *
 * الأمان: نعتمد على `app_metadata.role` أو قائمة المديرين المضبوطة
 * على الخادم فقط. لا نقبل `user_metadata.role` لأنه قابل للتزوير من العميل.
 *
 * الجلسات القديمة (signed cookie) تُعالج في `src/lib/session.ts` بعد
 * التحقق من HMAC — وليس هنا. هذا الفصل مقصود: كل طبقة تتحقق من
 * مصدرها فقط، ولا تثق بأي بديل غير موقَّع.
 */
export async function getCurrentUser(): Promise<AppUser | null> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.getUser();
    if (error || !data?.user?.email) return null;

    const user = data.user;
    const rawEmail = user.email;
    if (typeof rawEmail !== "string" || !rawEmail.trim()) return null;

    const email = rawEmail.toLowerCase().trim();
    // The access token returned by password sign-in may predate the admin
    // app_metadata update. An active server-side manager profile is also a
    // trusted grant and keeps the first post-login request consistent.
    const db = await readDbStrict();
    const activeManagerProfile = Object.entries(db.managerProfiles || {}).some(
      ([profileEmail, profile]) =>
        String(profileEmail).trim().toLowerCase() === email && profile?.active === true
    );
    const role = resolveTrustedRole(user.app_metadata?.role, email, activeManagerProfile);

    return {
      email,
      role,
      supabaseId: user.id,
      source: "supabase",
    };
  } catch {
    return null;
  }
}