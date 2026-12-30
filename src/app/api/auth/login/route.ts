export const dynamic = "force-dynamic";
export const revalidate = 0;

import { setSessionCookies, setPendingTwoFactorCookie } from "@/lib/session";
import { NextResponse } from "next/server";
import { readDb, writeDb, mutateDb } from "@/lib/db";
import { getRoleFromEmail, isConfiguredManagerEmail, verifyPassword } from "@/lib/auth-utils";
import { fullManagerPermissions } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { mapAuthError } from "@/lib/auth/error-messages";
import { resolveLoginIdentifier } from "@/lib/login-identifier";

type SbUser = { id: string; email: string };

/**
 * Top-level handler: wraps the entire login flow in a try/catch so that any
 * unhandled exception (DB read failure, missing env vars, Supabase client
 * init failure, etc.) is logged with a full stack trace and returns a
 * controlled JSON 500 instead of crashing the serverless function silently.
 */
export async function POST(req: Request) {
  const __t0 = Date.now();
  console.log(`[login-timing] START`);

  try {
    return await handleLogin(req, __t0);
  } catch (err: any) {
    console.error(`[login-timing] UNHANDLED ERROR after ${Date.now() - __t0}ms`, {
      name: err?.name,
      message: err?.message,
      code: err?.code,
      stack: err?.stack?.split("\n").slice(0, 10).join("\n"),
    });
    return NextResponse.json(
      { error: "خطأ غير متوقع في الخادم أثناء تسجيل الدخول. حاول مرة أخرى." },
      { status: 500 }
    );
  }
}

async function handleLogin(req: Request, __t0: number) {
  // ---------------------------------------------------------------------------
  // 1. Parse and validate request body
  // ---------------------------------------------------------------------------
  const body = await req.json().catch(() => null);
  const identifier = String(body?.identifier ?? body?.email ?? "").trim();
  const password = body?.password?.toString();

  if (!identifier || !password) {
    return NextResponse.json(
      { error: "البريد الإلكتروني أو معرّف المستثمر وكلمة المرور مطلوبان." },
      { status: 400 }
    );
  }
  if (password.length < 6) {
    return NextResponse.json(
      { error: "كلمة المرور قصيرة جداً (6 أحرف على الأقل)." },
      { status: 400 }
    );
  }

  // ---------------------------------------------------------------------------
  // 2. Read DB (staged logging to pinpoint failures)
  // ---------------------------------------------------------------------------
  console.log(`[login-timing] before readDb`);
  let db: Awaited<ReturnType<typeof readDb>>;
  try {
    db = await readDb();
  } catch (dbError: any) {
    console.error(`[login-timing] readDb FAILED after ${Date.now() - __t0}ms`, {
      message: dbError?.message,
      code: dbError?.code,
    });
    return NextResponse.json(
      {
        error: `تعذر قراءة بيانات النظام: ${dbError?.message || dbError?.code || "خطأ غير معروف"}`,
        code: dbError?.code,
      },
      { status: 503 }
    );
  }
  console.log(`[login-timing] after readDb (${Date.now() - __t0}ms)`);

  // ---------------------------------------------------------------------------
  // 3. Resolve login identifier -> email
  // ---------------------------------------------------------------------------
  const identity = resolveLoginIdentifier(identifier, db.investors || []);
  if (!identity.ok) {
    const message =
      identity.reason === "not_found"
        ? "معرّف المستثمر غير موجود. تحقق من الرقم أو تواصل مع الإدارة."
        : identity.reason === "ambiguous"
          ? "يوجد تعارض في المعرّف الشخصي. أوقفنا الدخول لحماية الحساب؛ تواصل مع الإدارة."
          : identity.reason === "missing_email"
            ? "هذا المعرّف غير مرتبط ببريد دخول صالح. تواصل مع الإدارة لربط الحساب دون إنشاء حساب جديد."
            : "أدخل بريداً إلكترونياً صالحاً أو معرّف المستثمر المكوّن من 10 أرقام.";
    return NextResponse.json({ error: message }, { status: 401 });
  }
  const email = identity.email;
  const matchedInvestor = identity.investor;

  // ---------------------------------------------------------------------------
  // 4. Resolve manager profile (case-insensitive) and role
  // ---------------------------------------------------------------------------
  const managerProfileEntry = Object.entries(db.managerProfiles || {}).find(
    ([profileEmail]) => String(profileEmail).trim().toLowerCase() === email
  );
  const existingManagerProfile = managerProfileEntry?.[1];

  if (existingManagerProfile?.active === false) {
    return NextResponse.json(
      { error: "تم تعطيل حساب المدير. يجب إعادة تفعيله من إدارة المديرين أولاً." },
      { status: 403 }
    );
  }

  let role =
    existingManagerProfile?.active === true || isConfiguredManagerEmail(email)
      ? "manager"
      : getRoleFromEmail(email);

  const investor =
    matchedInvestor ||
    (db.investors || []).find(
      (i: any) => String(i.email || "").trim().toLowerCase() === email
    );

  // ---------------------------------------------------------------------------
  // 5. Create Supabase client (guarded)
  // ---------------------------------------------------------------------------
  console.log(`[login-timing] before createClient`);
  let supabase: Awaited<ReturnType<typeof createClient>>;
  try {
    supabase = await createClient();
  } catch (clientError: any) {
    console.error(`[login-timing] createClient FAILED after ${Date.now() - __t0}ms`, {
      message: clientError?.message,
    });
    return NextResponse.json(
      { error: "إعدادات Supabase غير مكتملة على الخادم. تواصل مع الدعم." },
      { status: 503 }
    );
  }
  console.log(`[login-timing] after createClient (${Date.now() - __t0}ms)`);

  try {
    await supabase.auth.signOut({ scope: "local" });
  } catch {
    /* Continue with explicit password authentication. */
  }

  let sbUser: SbUser | null = null;
  let authMethod: "supabase" | "legacy-migrated" = "supabase";

  // ---------------------------------------------------------------------------
  // 6. Primary auth: Supabase signInWithPassword
  // ---------------------------------------------------------------------------
  console.log(`[login-timing] before signInWithPassword`);
  const { data: sbData, error: sbError } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  console.log(`[login-timing] after signInWithPassword (${Date.now() - __t0}ms)`, {
    hasError: !!sbError,
    code: sbError?.code,
  });

  if (!sbError && sbData?.user) {
    sbUser = { id: sbData.user.id, email: sbData.user.email! };
    const trustedAppRole = sbData.user.app_metadata?.role;

    // Server allowlist / active manager profile takes precedence over
    // stale app_metadata.
    if (isConfiguredManagerEmail(email) || existingManagerProfile?.active === true) {
      role = "manager";
    } else if (trustedAppRole === "investor" || trustedAppRole === "manager") {
      role = trustedAppRole;
    }

    // Manager must be explicitly authorized.
    if (role === "manager") {
      const existingProfile = existingManagerProfile;
      const explicitlyAllowed = isConfiguredManagerEmail(email);
      const explicitlyProvisioned = existingProfile?.active === true;
      if (!explicitlyAllowed && !explicitlyProvisioned) {
        return NextResponse.json(
          { error: "حساب المدير غير مفعّل في قائمة المديرين المعتمدة." },
          { status: 403 }
        );
      }

      // Persist trusted role in app_metadata for manually-created users.
      if (sbData.user.app_metadata?.role !== "manager") {
        try {
          const { data: updated, error: updateError } =
            await getSupabaseAdmin().auth.admin.updateUserById(sbData.user.id, {
              app_metadata: { ...(sbData.user.app_metadata || {}), role: "manager" },
            });
          if (updateError || !updated?.user) {
            console.error("[login] Could not persist manager app_metadata:", updateError);
            return NextResponse.json(
              {
                error:
                  "تم التحقق من كلمة المرور، لكن تعذر حفظ دور المدير في Supabase. تحقق من SUPABASE_SECRET_KEY ثم أعد المحاولة.",
              },
              { status: 503 }
            );
          }
        } catch (adminError: any) {
          console.error("[login] Supabase admin client unavailable:", adminError?.message);
          return NextResponse.json(
            {
              error:
                "تعذر الاتصال بصلاحيات Supabase الإدارية. تحقق من SUPABASE_SECRET_KEY وإعدادات الخادم.",
            },
            { status: 503 }
          );
        }
      }

      // Create/refresh the manager profile before issuing any manager session.
      try {
        await mutateDb((fresh) => {
          fresh.managerProfiles = fresh.managerProfiles || {};
          const current =
            Object.entries(fresh.managerProfiles).find(
              ([profileEmail]) => String(profileEmail).trim().toLowerCase() === email
            )?.[1] ||
            existingProfile ||
            {};
          fresh.managerProfiles[email] = {
            ...current,
            name: current.name || String(sbData.user.user_metadata?.name || "مدير النظام"),
            active: true,
            permissions: current.permissions || fullManagerPermissions(),
            supabaseUserId: sbData.user.id,
            provisionedAt: current.provisionedAt || new Date().toISOString(),
          };
        });
        // Refresh snapshot so the audit-history write below cannot overwrite
        // the manager profile created by mutateDb.
        db = await readDb();
      } catch (profileError: any) {
        console.error("[login] Could not persist manager profile:", profileError?.message);
        return NextResponse.json(
          { error: "تعذر حفظ ملف المدير وصلاحياته. لم يتم إنشاء جلسة دخول." },
          { status: 503 }
        );
      }
    }
  } else {
    // -----------------------------------------------------------------------
    // 7. Fallback: legacy migration (investors only, requires valid hash)
    // -----------------------------------------------------------------------
    if (role === "manager") {
      return NextResponse.json(
        { error: mapAuthError("invalid_credentials", email) },
        { status: 401 }
      );
    }

    if (!investor || !investor.passwordHash || !verifyPassword(password, investor.passwordHash)) {
      return NextResponse.json(
        { error: mapAuthError(sbError?.code || "invalid_credentials", email) },
        { status: 401 }
      );
    }

    authMethod = "legacy-migrated";

    let admin;
    try {
      admin = getSupabaseAdmin();
    } catch (adminInitError: any) {
      console.error("[login] getSupabaseAdmin failed:", adminInitError?.message);
      return NextResponse.json(
        {
          error:
            "تعذر الاتصال بصلاحيات Supabase الإدارية. تحقق من SUPABASE_SECRET_KEY وإعدادات الخادم.",
        },
        { status: 503 }
      );
    }

    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      app_metadata: { role },
    });

    if (createErr) {
      const { data: retry } = await supabase.auth.signInWithPassword({ email, password });
      if (retry?.user) {
        sbUser = { id: retry.user.id, email: retry.user.email! };
      } else {
        return NextResponse.json(
          { error: "تعذّر تجهيز الحساب في النظام الجديد. تواصل مع الدعم لتعيين كلمة المرور." },
          { status: 409 }
        );
      }
    } else if (created?.user) {
      const { data: signIn } = await supabase.auth.signInWithPassword({ email, password });
      if (signIn?.user) {
        sbUser = { id: signIn.user.id, email: signIn.user.email! };
      }
    }

    if (!sbUser) {
      return NextResponse.json(
        { error: "فشل تسجيل الدخول. تحقق من اتصالك أو تواصل مع الدعم." },
        { status: 500 }
      );
    }
  }

  // ---------------------------------------------------------------------------
  // 8. Investor lifecycle checks (never suspend a manager)
  // ---------------------------------------------------------------------------
  if (
    role === "investor" &&
    investor &&
    (investor.archived === true ||
      ["inactive", "suspended", "blocked", "archived"].includes(
        String(investor.status || "").toLowerCase()
      ))
  ) {
    return NextResponse.json(
      { error: "الحساب موقوف حالياً. تواصل مع الإدارة." },
      { status: 403 }
    );
  }

  if (role === "investor" && !investor) {
    const pendingSignup = (db.pendingSignups || []).find(
      (item: any) => String(item.email || "").toLowerCase() === email
    );
    if (!pendingSignup) {
      return NextResponse.json({ error: "الحساب غير معتمد أو غير موجود" }, { status: 403 });
    }
    if (
      pendingSignup.emailVerificationPending === true &&
      pendingSignup.emailVerified !== true &&
      !pendingSignup.invited
    ) {
      await supabase.auth.signOut({ scope: "local" });
      return NextResponse.json(
        { error: "يجب تأكيد البريد الإلكتروني قبل تسجيل الدخول." },
        { status: 403 }
      );
    }
  }

  // ---------------------------------------------------------------------------
  // 9. 2FA gate (investors only)
  // ---------------------------------------------------------------------------
  if (role === "investor" && investor?.twoFAEnabled === true) {
    const res = NextResponse.json({
      ok: false,
      requires2FA: true,
      email,
      message: "أدخل رمز المصادقة الثنائية.",
    });
    setPendingTwoFactorCookie(res, { email, role });
    await supabase.auth.signOut({ scope: "local" });
    return res;
  }

  // ---------------------------------------------------------------------------
  // 10. Login history (best-effort, non-blocking)
  // ---------------------------------------------------------------------------
  const target = role === "investor" ? "/portal/dashboard" : "/app/dashboard";
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown";
  const userAgent = req.headers.get("user-agent") || "unknown";

  db.loginHistory = db.loginHistory || [];
  db.loginHistory.unshift({
    id: `LOGIN-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    email,
    role,
    timestamp: new Date().toISOString(),
    ip,
    userAgent,
    method: authMethod,
    success: true,
  });
  db.loginHistory = db.loginHistory.slice(0, 100);

  if (sbUser && investor && role === "investor") {
    (investor as any).supabaseUserId = sbUser.id;
  }

  try {
    void writeDb(db).catch((e: any) =>
      console.warn("[login] loginHistory write failed (non-blocking):", e?.message || e)
    );
  } catch (firstError: any) {
    console.warn("[login] writeDb failed (attempt 1), retrying:", firstError?.message);
    try {
      const fresh = await readDb();
      const freshInvestor = (fresh.investors || []).find(
        (i: any) => (i.email || "").toLowerCase() === email
      );
      if (freshInvestor && sbUser && role === "investor") {
        (freshInvestor as any).supabaseUserId = sbUser.id;
      }
      fresh.loginHistory = fresh.loginHistory || [];
      fresh.loginHistory.unshift({
        id: `LOGIN-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        email,
        role,
        timestamp: new Date().toISOString(),
        ip,
        userAgent,
        method: authMethod,
        success: true,
      });
      fresh.loginHistory = fresh.loginHistory.slice(0, 100);
      await writeDb(fresh);
    } catch (secondError: any) {
      console.warn(
        "[login] writeDb failed (attempt 2) — issuing session anyway:",
        secondError?.message
      );
    }
  }

  // ---------------------------------------------------------------------------
  // 11. Issue session and return
  // ---------------------------------------------------------------------------
  console.log(`[login-timing] TOTAL = ${Date.now() - __t0}ms`);
  const res = NextResponse.json({ ok: true, redirect: target, role });
  setSessionCookies(res, { email, role, supabaseId: sbUser?.id });
  return res;
}