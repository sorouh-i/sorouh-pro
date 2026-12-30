import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { clearPendingTwoFactorCookie, clearSessionCookies } from "@/lib/session";

export async function POST() {
  const res = NextResponse.json({ ok: true });
  try {
    const supabase = await createClient();
    await supabase.auth.signOut({ scope: "local" });
  } catch {
    // Always invalidate browser cookies even when Supabase is temporarily unavailable.
  }
  const cookieStore = await cookies();
  for (const cookie of cookieStore.getAll()) {
    if (cookie.name.startsWith("sb-")) {
      res.cookies.set(cookie.name, "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 0 });
    }
  }
  const response = res;
  clearSessionCookies(res);
  clearSessionCookies(response);
  clearPendingTwoFactorCookie(response);
  return res;
}

export async function GET() {
  return POST();
}
