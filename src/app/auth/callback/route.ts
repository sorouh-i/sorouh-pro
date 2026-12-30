import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { readDbStrict, mutateDb } from "@/lib/db";
import { isConfiguredManagerEmail } from "@/lib/auth-utils";
import { setSessionCookies } from "@/lib/session";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function normalizedEmail(value: unknown): string {
  return String(value || "").trim().toLowerCase();
}

function safeNext(value: string | null): string | null {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return null;
  return value;
}

export async function GET(request: NextRequest) {
  const origin = request.nextUrl.origin;
  const loginUrl = new URL("/login", origin);
  const code = request.nextUrl.searchParams.get("code");
  const next = safeNext(request.nextUrl.searchParams.get("next"));
  if (!code) {
    loginUrl.searchParams.set("error", "oauth_code_missing");
    return NextResponse.redirect(loginUrl);
  }

  try {
    const supabase = await createClient();
    const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
    if (exchangeError) throw exchangeError;

    const { data, error: userError } = await supabase.auth.getUser();
    const user = data?.user;
    const email = normalizedEmail(user?.email);
    if (userError || !user || !email) throw new Error("تعذر التحقق من حساب Google.");

    const flow = request.nextUrl.searchParams.get("flow");
    if (flow === "email-verification") {
      if (!user.email_confirmed_at) throw new Error("لم يؤكد Supabase ملكية البريد الإلكتروني بعد.");
      await mutateDb((fresh) => {
        const pending = (fresh.pendingSignups || []).find((row: any) =>
          normalizedEmail(row.email) === email && String(row.supabaseUserId || "") === user.id
        );
        if (!pending || pending.invited === true || pending.emailVerificationPending !== true) {
          throw new Error("لا يوجد طلب تسجيل عام مطابق لحساب التحقق.");
        }
        pending.emailVerified = true;
        pending.emailVerificationPending = false;
        pending.emailVerifiedAt = new Date().toISOString();
      });
      await supabase.auth.signOut({ scope: "local" });
      return NextResponse.redirect(new URL(next || "/signup/verified", origin));
    }

    const db = await readDbStrict();
    const investor = (db.investors || []).find((row: any) => normalizedEmail(row.email) === email);
    const pending = (db.pendingSignups || []).some((row: any) => normalizedEmail(row.email) === email);
    const managerProfile = db.managerProfiles?.[email];
    const metadataRole = user.app_metadata?.role;
    const managerAuthorized = isConfiguredManagerEmail(email) || managerProfile?.active === true;
    let role: "manager" | "investor";

    if (metadataRole === "manager" || isConfiguredManagerEmail(email) || managerProfile?.active === true) {
      if (!managerAuthorized) throw new Error("حساب المدير غير معتمد لتسجيل الدخول.");
      role = "manager";
    } else {
      role = "investor";
      if (!investor && !pending) throw new Error("لا يوجد حساب InvestorDesk مرتبط بهذا البريد. استخدم رابط الدعوة أو تواصل مع المدير.");
      if (investor && (investor.archived === true || ["inactive", "suspended", "blocked", "archived"].includes(String(investor.status || "").toLowerCase()))) {
        throw new Error("الحساب موقوف حاليًا. تواصل مع الإدارة.");
      }
      if (investor?.twoFAEnabled === true) {
        // OAuth cannot bypass the existing InvestorDesk second-factor flow.
        await supabase.auth.signOut({ scope: "local" });
        loginUrl.searchParams.set("error", "oauth_two_factor_required");
        return NextResponse.redirect(loginUrl);
      }
    }

    try {
      await mutateDb((fresh) => {
        fresh.loginHistory = fresh.loginHistory || [];
        fresh.loginHistory.unshift({
          id: `LOGIN-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          email, role, timestamp: new Date().toISOString(),
          ip: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown",
          userAgent: request.headers.get("user-agent") || "unknown",
          method: "google-oauth", success: true,
        });
        fresh.loginHistory = fresh.loginHistory.slice(0, 100);
        if (role === "investor") {
          const row = (fresh.investors || []).find((item: any) => normalizedEmail(item.email) === email);
          if (row) row.supabaseUserId = user.id;
        }
      });
    } catch (writeError) {
      console.warn("[google-oauth] Login history persistence failed:", writeError);
    }

    const target = next || (role === "manager" ? "/app/dashboard" : "/portal/dashboard");
    const response = NextResponse.redirect(new URL(target, origin));
    setSessionCookies(response, { email, role, name: String(user.user_metadata?.full_name || user.user_metadata?.name || investor?.name || "") || undefined });
    return response;
  } catch (error) {
    console.error("[google-oauth] Callback failed:", error);
    loginUrl.searchParams.set("error", "oauth_failed");
    return NextResponse.redirect(loginUrl);
  }
}
