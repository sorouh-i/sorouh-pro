export const dynamic = "force-dynamic";
export const revalidate = 0;

import { NextResponse } from "next/server";
import { readDbStrict, mutateDb } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { hasPermission, isPrimaryManagerEmail } from "@/lib/permissions";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { randomUUID, randomBytes } from "node:crypto";

function normalizeEmail(value: unknown) { return String(value || "").trim().toLowerCase(); }
async function managerAllowed(user: Awaited<ReturnType<typeof getSessionUser>>, action: "view" | "create" | "update") {
  return Boolean(user && user.role === "manager" && (isPrimaryManagerEmail(user.email) || await hasPermission(user, "accountRecovery", action)));
}
function syntheticAuthEmail(investor: any) {
  const publicId = String(investor.publicUserId || "").replace(/[^0-9]/g, "");
  const stableId = publicId || String(investor.id || "investor").replace(/[^a-zA-Z0-9]/g, "").slice(-24) || randomUUID().replace(/-/g, "");
  return `investor_${stableId}@placeholder.local`;
}

async function findAuthUser(email: string, storedId?: string, investorId?: string, publicUserId?: string) {
  const admin = getSupabaseAdmin();
  if (storedId) {
    const { data, error } = await admin.auth.admin.getUserById(storedId);
    if (!error && data.user) return data.user;
  }
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    const match = data.users.find((u) =>
      (investorId && String(u.user_metadata?.investorId || "") === investorId) ||
      (publicUserId && String(u.user_metadata?.publicUserId || "") === publicUserId) ||
      (email && normalizeEmail(u.email) === email
      )
    );
    if (match) return match;
    if (data.users.length < 1000) break;
  }
  return null;
}

async function ensureAuthUser(investor: any) {
  const admin = getSupabaseAdmin();
  const originalEmail = normalizeEmail(investor.email);
  const email = originalEmail || syntheticAuthEmail(investor);
  const found = await findAuthUser(email, investor.supabaseUserId, String(investor.id || ""), String(investor.publicUserId || ""));
  if (found) {
    const linkedInvestorId = String(found.user_metadata?.investorId || "");
    if (found.app_metadata?.role === "manager" || (linkedInvestorId && linkedInvestorId !== String(investor.id || ""))) {
      throw new Error("تم العثور على هوية مصادقة مرتبطة بحساب آخر أو مدير. أوقفنا العملية لحماية الحسابات.");
    }
    // Attach stable investor metadata to older Auth users without replacing any
    // unrelated metadata. This makes subsequent resolution deterministic.
    const metadata = { ...(found.user_metadata || {}), investorId: String(investor.id || ""), ...(investor.publicUserId ? { publicUserId: String(investor.publicUserId) } : {}) };
    const { data: updated, error: metadataError } = await admin.auth.admin.updateUserById(found.id, { user_metadata: metadata, app_metadata: { ...(found.app_metadata || {}), role: found.app_metadata?.role || "investor" } });
    if (metadataError) throw metadataError;
    return { user: updated.user || found, email: normalizeEmail(found.email) || email, created: false };
  }

  // Provision only the missing Supabase identity for this existing investor row.
  // This is not a second Investor/account record. The random password is never disclosed.
  const temporaryPassword = `${randomBytes(24).toString("hex")}Aa9!`;
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: temporaryPassword,
    email_confirm: true,
    app_metadata: { role: "investor" },
    user_metadata: {
      name: String(investor.name || "مستثمر"),
      investorId: String(investor.id || ""),
      ...(investor.publicUserId ? { publicUserId: String(investor.publicUserId) } : {}),
    },
  });
  if (error || !data.user) {
    // A concurrent request may have created this identity. Re-resolve instead of
    // creating another one or treating the conflict as a hard failure.
    const raced = await findAuthUser(email, investor.supabaseUserId, String(investor.id || ""), String(investor.publicUserId || ""));
    if (raced) return { user: raced, email: normalizeEmail(raced.email) || email, created: false };
    throw new Error(error?.message || "تعذر إنشاء هوية المصادقة المرتبطة بالمستثمر");
  }
  return { user: data.user, email: normalizeEmail(data.user.email) || email, created: true };
}

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!(await managerAllowed(user, "view"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  try {
    const db = await readDbStrict();
    const investors = (db.investors || []).filter((i: any) => !i.archived).map((i: any) => ({
      id: String(i.id || ""), name: String(i.name || "مستثمر"), publicUserId: i.publicUserId,
      email: String(i.email || "").endsWith("@placeholder.local") ? "" : i.email,
      accessStatus: i.accessStatus,
      hasAuthAccount: Boolean(i.supabaseUserId),
    }));
    return NextResponse.json({ investors }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[account-recovery][GET]", error);
    return NextResponse.json({ error: "تعذر قراءة حسابات المستثمرين" }, { status: 503 });
  }
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => null);
  const action = body?.action;
  if (action !== "generate-link" && action !== "revoke-sessions") return NextResponse.json({ error: "إجراء غير صالح" }, { status: 400 });
  const permissionAction = action === "generate-link" ? "create" : "update";
  if (!(await managerAllowed(user, permissionAction))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const investorId = typeof body?.investorId === "string" ? body.investorId.trim() : "";
  if (!investorId) return NextResponse.json({ error: "المستثمر مطلوب" }, { status: 400 });

  try {
    const db = await readDbStrict();
    const investor = (db.investors || []).find((i: any) => String(i.id) === investorId && !i.archived);
    if (!investor) return NextResponse.json({ error: "المستثمر غير موجود" }, { status: 404 });
    const { user: authUser, email: authEmail, created: authCreated } = await ensureAuthUser(investor);
    if (!authEmail) return NextResponse.json({ error: "تعذر تحديد بريد المصادقة الداخلي لهذا المستثمر." }, { status: 409 });
    // Persist the identity linkage (and internal placeholder email only when the
    // investor had no email) so later actions resolve the same Auth user.
    await mutateDb((fresh) => {
      const row = (fresh.investors || []).find((i: any) => String(i.id) === investorId);
      if (row) {
        row.supabaseUserId = authUser.id;
        if (!normalizeEmail(row.email)) row.email = authEmail;
        // Supabase Auth is now the credential source; remove any legacy local hash.
        delete row.passwordHash;
      }
    });

    if (action === "generate-link") {
      const origin = new URL(req.url).origin;
      const { data, error } = await getSupabaseAdmin().auth.admin.generateLink({ type: "recovery", email: authEmail });
      if (error || !data?.properties?.hashed_token) {
        console.error("[account-recovery] generateLink failed", error?.message);
        return NextResponse.json({ error: "تعذر إنشاء رابط الاستعادة. تحقق من إعدادات Supabase Auth وRedirect URLs." }, { status: 502 });
      }
      const now = new Date().toISOString();
      const auditId = `AUD-${randomUUID()}`;
      await mutateDb((fresh) => {
        const row = (fresh.investors || []).find((i: any) => String(i.id) === investorId);
        if (row) { row.supabaseUserId = authUser.id; if (!normalizeEmail(row.email)) row.email = authEmail; }
        fresh.auditLog = fresh.auditLog || [];
        fresh.auditLog.push({ id: auditId, timestamp: now, actor: user.email, actorRole: "manager", action: "إنشاء رابط استعادة كلمة المرور", entityId: investorId, entityName: investor.name, details: `تم إصدار رابط استعادة لهوية المستثمر المرتبطة${authCreated ? " (تم إنشاء هوية مصادقة مرتبطة لأول مرة)" : ""}. لا يحتوي سجل التدقيق على الرابط أو الرمز.` });
      });
      const recoveryUrl = new URL("/reset-password", origin);
      recoveryUrl.searchParams.set("token_hash", data.properties.hashed_token);
      recoveryUrl.searchParams.set("type", "recovery");
      return NextResponse.json({ ok: true, recoveryUrl: recoveryUrl.toString() }, { headers: { "Cache-Control": "no-store" } });
    }

    const admin = getSupabaseAdmin();
    // Supabase admin.signOut requires the user's access JWT, not their UUID.
    // Rotating the password administratively invalidates refresh sessions.
    // Use a random, undisclosed password and issue a recovery link so the investor can regain access.
    const temporaryPassword = `${randomBytes(24).toString("hex")}Aa9!`;
    const { error: passwordError } = await admin.auth.admin.updateUserById(authUser.id, { password: temporaryPassword });
    if (passwordError) {
      console.error("[account-recovery] password rotation failed", passwordError.message);
      return NextResponse.json({ error: `تعذر إبطال جلسات المصادقة: ${passwordError.message}. لم يتم تأكيد إلغاء الجلسات.` }, { status: 502 });
    }
    const now = new Date().toISOString();
    const auditId = `AUD-${randomUUID()}`;
    await mutateDb((fresh) => {
      const row = (fresh.investors || []).find((i: any) => String(i.id) === investorId);
      if (row) { row.supabaseUserId = authUser.id; row.sessionRevokedAt = now; }
      fresh.auditLog = fresh.auditLog || [];
      fresh.auditLog.push({ id: auditId, timestamp: now, actor: user.email, actorRole: "manager", action: "إلغاء جلسات المستثمر", entityId: investorId, entityName: investor.name, details: "تم تدوير كلمة المرور لإبطال جلسات المصادقة القديمة وإبطال جلسات InvestorDesk الموقعة. لم يُسجّل كلمة المرور." });
    });
    const origin = new URL(req.url).origin;
    const { data: recovery, error: linkError } = await admin.auth.admin.generateLink({ type: "recovery", email: authEmail });
    if (linkError || !recovery?.properties?.hashed_token) {
      console.error("[account-recovery] recovery link after rotation failed", linkError?.message);
      return NextResponse.json({ error: "تم إلغاء الجلسات وتدوير كلمة المرور، لكن تعذر إنشاء رابط الاستعادة. استخدم إنشاء رابط استعادة لإصدار رابط جديد." }, { status: 502 });
    }
    await mutateDb((fresh) => {
      fresh.auditLog = fresh.auditLog || [];
      fresh.auditLog.push({ id: `AUD-${randomUUID()}`, timestamp: new Date().toISOString(), actor: user.email, actorRole: "manager", action: "إصدار رابط استعادة بعد إلغاء الجلسات", entityId: investorId, entityName: investor.name, details: "تم إصدار رابط استعادة بعد إبطال الجلسات. الرابط والرمز غير محفوظين في سجل التدقيق." });
    });
    const recoveryUrl = new URL("/reset-password", origin);
    recoveryUrl.searchParams.set("token_hash", recovery.properties.hashed_token);
    recoveryUrl.searchParams.set("type", "recovery");
    return NextResponse.json({ ok: true, revokedAt: now, recoveryUrl: recoveryUrl.toString() }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[account-recovery][POST]", error);
    return NextResponse.json({ error: "تعذر تنفيذ العملية. تحقق من إعدادات Supabase وقاعدة البيانات." }, { status: 503 });
  }
}
