import { createHmac, createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/get-user";
import { readDbStrict } from "@/lib/db";
import { isConfiguredManagerEmail } from "@/lib/auth-utils";
import { resolveInvestorForSession } from "@/lib/session-scope";

const COOKIE_NAME = "demo_user";
const SIGNATURE_COOKIE_NAME = "demo_user_sig";
const INVESTOR_DEVICE_COOKIE_NAME = "investor_device";
export function investorDeviceCookieName(email: string): string {
  return `${INVESTOR_DEVICE_COOKIE_NAME}_${createHash("sha256").update(normalizeEmail(email)).digest("hex").slice(0, 16)}`;
}
const PENDING_2FA_COOKIE_NAME = "pending_2fa";
const PENDING_2FA_SIGNATURE_COOKIE_NAME = "pending_2fa_sig";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30;
type SessionRole = "investor" | "manager";
type SessionPayload = {
  email: string;
  role: SessionRole;
  name?: string;
  supabaseId?: string;
  issuedAt: number;
  expiresAt: number;
};

export type SessionUser = {
  email: string;
  role: SessionRole;
  name?: string;
  investorId?: string;
  supabaseId?: string;
  source: "supabase" | "signed-cookie";
};

function getSigningSecret(): string {
  const secret = process.env.SESSION_SECRET || process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret || secret.length < 32) {
    throw new Error("A server-only SESSION_SECRET (at least 32 characters) is required.");
  }
  return secret;
}

function sign(value: string): string {
  return createHmac("sha256", getSigningSecret()).update(value).digest("base64url");
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

function normalizeEmail(value: unknown): string {
  return String(value || "").trim().toLowerCase();
}

function parseSignedCookie(raw: string | undefined, signature: string | undefined): SessionPayload | null {
  if (!raw || !signature) return null;
  try {
    const expected = sign(raw);
    if (!safeEqual(signature, expected)) return null;
    const payload = JSON.parse(raw) as Partial<SessionPayload>;
    const email = normalizeEmail(payload.email);
    if (!email || !email.includes("@")) return null;
    if (payload.role !== "investor" && payload.role !== "manager") return null;
    if (!Number.isSafeInteger(payload.issuedAt) || !Number.isSafeInteger(payload.expiresAt)) return null;
    const now = Date.now();
    if (payload.issuedAt! > now + 60_000 || payload.expiresAt! <= now) return null;
    if (payload.expiresAt! - payload.issuedAt! > SESSION_TTL_SECONDS * 1000) return null;
    return {
      email,
      role: payload.role,
      name: typeof payload.name === "string" ? payload.name.slice(0, 120) : undefined,
      supabaseId: typeof payload.supabaseId === "string" && payload.supabaseId.trim() ? payload.supabaseId.trim() : undefined,
      issuedAt: payload.issuedAt!,
      expiresAt: payload.expiresAt!,
    };
  } catch {
    return null;
  }
}

export function setSessionCookies(
  response: NextResponse,
  user: { email: string; role: SessionRole; name?: string; supabaseId?: string }
): void {
  const email = normalizeEmail(user.email);
  if (!email || !email.includes("@") || (user.role !== "investor" && user.role !== "manager")) {
    throw new Error("Refusing to issue a session for invalid identity data.");
  }

  const issuedAt = Date.now();
  const payload: SessionPayload = {
    email,
    role: user.role,
    name: typeof user.name === "string" ? user.name.slice(0, 120) : undefined,
    supabaseId: typeof user.supabaseId === "string" && user.supabaseId.trim() ? user.supabaseId.trim() : undefined,
    issuedAt,
    expiresAt: issuedAt + SESSION_TTL_SECONDS * 1000,
  };
  const raw = JSON.stringify(payload);
  const common = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  };

  response.cookies.set(COOKIE_NAME, raw, common);
  response.cookies.set(SIGNATURE_COOKIE_NAME, sign(raw), common);
}

async function investorDeviceMatches(investor: any): Promise<boolean> {
  const expected = String(investor?.deviceBindingHash || "");
  if (!expected) return true; // Legacy accounts remain compatible until a manager rebinds them.
  const store = await cookies();
  const cookieName = investorDeviceCookieName(String(investor?.email || ""));
  const raw = store.get(cookieName)?.value || store.get(INVESTOR_DEVICE_COOKIE_NAME)?.value || "";
  if (!raw) return false;
  const actual = createHash("sha256").update(raw).digest("hex");
  return safeEqual(actual, expected);
}

export async function getSessionUser(): Promise<SessionUser | null> {
  if (await getPendingTwoFactorCookie()) return null;
  let verifiedSupabaseId: string | undefined;
  let current: Awaited<ReturnType<typeof getCurrentUser>> = null;
  // Prefer the authenticated Supabase identity. Never accept user_metadata as
  // an authorization source; getCurrentUser only accepts app_metadata or the
  // explicitly retained legacy manager identities.
  try {
    current = await getCurrentUser();
    if (current?.source === "supabase") {
      verifiedSupabaseId = current.supabaseId;
      const email = normalizeEmail(current.email);
      const db = await readDbStrict();
      const managerProfile = Object.entries(db.managerProfiles || {}).find(
        ([profileEmail]) => String(profileEmail).trim().toLowerCase() === email
      )?.[1];
      if (current.role === "manager" && managerProfile?.active === false) return null;
      if (current.role === "manager" && !isConfiguredManagerEmail(email) && managerProfile?.active !== true) return null;
      const investor = current.role === "investor"
        ? resolveInvestorForSession(db.investors || [], { email, supabaseId: current.supabaseId })
        : (db.investors || []).find((item: any) => normalizeEmail(item.email) === email);
      // Investor suspension/archival is not an authority over manager access.
      // A legacy investor row may share a manager email and must not lock out
      // the separately authenticated manager identity.
      if (current.role === "investor" && investor && (investor.archived === true || ["inactive", "suspended", "blocked", "archived"].includes(String(investor.status || "").toLowerCase()))) return null;
      if (current.role === "investor" && investor && !(await investorDeviceMatches(investor))) return null;
      if (current.role === "investor") {
        const pending = (db.pendingSignups || []).some(
          (item: any) => normalizeEmail(item.email) === email
        );
        if (!investor && !pending) return null;
      }
      return {
        email,
        role: current.role,
        name: investor?.name,
        investorId: investor?.id,
        supabaseId: current.supabaseId,
        source: "supabase",
      };
    }
  } catch (error) {
    // A transient Supabase error must not be converted into an authenticated
    // session. The signed legacy cookie below is independently verified.
    if (process.env.NODE_ENV !== "production") {
      console.error("[session] Supabase identity lookup failed:", error);
    }
  }

  const store = await cookies();
  const signed = parseSignedCookie(
    store.get(COOKIE_NAME)?.value,
    store.get(SIGNATURE_COOKIE_NAME)?.value
  );
  if (!signed) return null;
  // A bridge cookie issued alongside Supabase Auth must never resurrect
  // a session after the Supabase identity expires or changes.
  if (signed.supabaseId && signed.supabaseId !== verifiedSupabaseId) return null;
  if (signed.supabaseId && current && signed.supabaseId !== current.supabaseId) return null;

  // Manager sessions can only be minted after the login route has verified
  // the existing Supabase manager credential. The legacy identities remain
  // explicit until the real manager accounts are migrated and verified.
  const db = await readDbStrict();
  const signedManagerProfile = Object.entries(db.managerProfiles || {}).find(
    ([profileEmail]) => String(profileEmail).trim().toLowerCase() === signed.email
  )?.[1];
  if (signed.role === "manager" && signedManagerProfile?.active === false) return null;
  if (signed.role === "manager" && !isConfiguredManagerEmail(signed.email) && signedManagerProfile?.active !== true) return null;
  const investor = signed.role === "investor"
    ? resolveInvestorForSession(db.investors || [], { email: signed.email, supabaseId: signed.supabaseId })
    : (db.investors || []).find((item: any) => normalizeEmail(item.email) === signed.email);
  // Apply investor account-state restrictions only to investor sessions.
  // Manager sessions are authenticated independently and are not suspended
  // by a legacy investor profile with the same email.
  if (signed.role === "investor" && investor && (investor.archived === true || ["inactive", "suspended", "blocked", "archived"].includes(String(investor.status || "").toLowerCase()))) return null;
  if (signed.role === "investor" && investor && !(await investorDeviceMatches(investor))) return null;
  if (signed.role === "investor") {
    const revokedAt = investor?.sessionRevokedAt ? Date.parse(String(investor.sessionRevokedAt)) : 0;
    if (Number.isFinite(revokedAt) && revokedAt > 0 && signed.issuedAt <= revokedAt) return null;
    const pending = (db.pendingSignups || []).some(
      (item: any) => normalizeEmail(item.email) === signed.email
    );
    if (!investor && !pending) return null;
  }

  return {
    email: signed.email,
    role: signed.role,
    name: investor?.name || signed.name,
    investorId: investor?.id,
    source: "signed-cookie",
  };
}

type PendingTwoFactorPayload = {
  email: string;
  role: SessionRole;
  expires: number;
  issuedAt: number;
};

export function setPendingTwoFactorCookie(
  response: NextResponse,
  user: { email: string; role: SessionRole }
): void {
  const email = normalizeEmail(user.email);
  const issuedAt = Date.now();
  const payload: PendingTwoFactorPayload = {
    email,
    role: user.role,
    issuedAt,
    expires: issuedAt + 5 * 60 * 1000,
  };
  const raw = JSON.stringify(payload);
  const options = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: 300,
  };
  response.cookies.set(PENDING_2FA_COOKIE_NAME, raw, options);
  response.cookies.set(PENDING_2FA_SIGNATURE_COOKIE_NAME, sign(raw), options);
}

export async function getPendingTwoFactorCookie(): Promise<PendingTwoFactorPayload | null> {
  const store = await cookies();
  const raw = store.get(PENDING_2FA_COOKIE_NAME)?.value;
  const signature = store.get(PENDING_2FA_SIGNATURE_COOKIE_NAME)?.value;
  if (!raw || !signature || !safeEqual(signature, sign(raw))) return null;
  try {
    const value = JSON.parse(raw) as Partial<PendingTwoFactorPayload>;
    const email = normalizeEmail(value.email);
    if (!email || !email.includes("@")) return null;
    if (value.role !== "investor" && value.role !== "manager") return null;
    if (!Number.isSafeInteger(value.issuedAt) || !Number.isSafeInteger(value.expires)) return null;
    if (value.issuedAt! > Date.now() + 60_000 || value.expires! <= Date.now()) return null;
    if (value.expires! - value.issuedAt! > 5 * 60 * 1000) return null;
    return { email, role: value.role, issuedAt: value.issuedAt!, expires: value.expires! };
  } catch {
    return null;
  }
}

export function clearPendingTwoFactorCookie(response: NextResponse): void {
  response.cookies.set(PENDING_2FA_COOKIE_NAME, "", { httpOnly: true, path: "/", maxAge: 0 });
  response.cookies.set(PENDING_2FA_SIGNATURE_COOKIE_NAME, "", { httpOnly: true, path: "/", maxAge: 0 });
}

export function setInvestorDeviceCookie(response: NextResponse, token: string, email: string): void {
  const cookieName = investorDeviceCookieName(email);
  response.cookies.set(cookieName, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
}

export function clearSessionCookies(response: NextResponse): void {
  response.cookies.set(COOKIE_NAME, "", { httpOnly: true, path: "/", maxAge: 0 });
  response.cookies.set(SIGNATURE_COOKIE_NAME, "", { httpOnly: true, path: "/", maxAge: 0 });
}
