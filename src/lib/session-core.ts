import { createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30;
export type SessionRole = "investor" | "manager";
export type SessionPayload = {
  email: string; role: SessionRole; name?: string; supabaseId?: string; issuedAt: number; expiresAt: number;
};

function getSigningSecret(): string {
  const secret = process.env.SESSION_SECRET || process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret || secret.length < 32) throw new Error("A server-only SESSION_SECRET (at least 32 characters) is required.");
  return secret;
}
export function signSessionValue(value: string): string { return createHmac("sha256", getSigningSecret()).update(value).digest("base64url"); }
export function safeEqualSessionValue(a: string, b: string): boolean {
  const left = Buffer.from(a); const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}
export function normalizeSessionEmail(value: unknown): string { return String(value || "").trim().toLowerCase(); }
export function createSignedSession(emailInput: string, role: SessionRole, name?: string, now = Date.now(), supabaseId?: string) {
  const email = normalizeSessionEmail(emailInput);
  if (!email || !email.includes("@") || (role !== "investor" && role !== "manager")) throw new Error("Invalid session identity.");
  const payload: SessionPayload = { email, role, name: typeof name === "string" ? name.slice(0, 120) : undefined, supabaseId: typeof supabaseId === "string" && supabaseId.trim() ? supabaseId.trim() : undefined, issuedAt: now, expiresAt: now + SESSION_TTL_SECONDS * 1000 };
  const raw = JSON.stringify(payload);
  return { raw, signature: signSessionValue(raw), payload };
}
export function parseSignedSession(raw: string | undefined, signature: string | undefined, now = Date.now()): SessionPayload | null {
  if (!raw || !signature) return null;
  try {
    if (!safeEqualSessionValue(signature, signSessionValue(raw))) return null;
    const payload = JSON.parse(raw) as Partial<SessionPayload>;
    const email = normalizeSessionEmail(payload.email);
    if (!email || !email.includes("@") || (payload.role !== "investor" && payload.role !== "manager")) return null;
    if (!Number.isSafeInteger(payload.issuedAt) || !Number.isSafeInteger(payload.expiresAt)) return null;
    if (payload.issuedAt! > now + 60_000 || payload.expiresAt! <= now) return null;
    if (payload.expiresAt! - payload.issuedAt! > SESSION_TTL_SECONDS * 1000) return null;
    const supabaseId = typeof payload.supabaseId === "string" && payload.supabaseId.trim() ? payload.supabaseId.trim() : undefined;
    return { email, role: payload.role, name: typeof payload.name === "string" ? payload.name.slice(0, 120) : undefined, supabaseId, issuedAt: payload.issuedAt!, expiresAt: payload.expiresAt! };
  } catch { return null; }
}
export function isSessionRevoked(session: Pick<SessionPayload, "issuedAt">, revokedAt: string | number | null | undefined): boolean {
  const timestamp = revokedAt ? Date.parse(String(revokedAt)) : 0;
  return Number.isFinite(timestamp) && timestamp > 0 && session.issuedAt <= timestamp;
}
export function sessionCookieOptions(isProduction: boolean) {
  return { httpOnly: true, secure: isProduction, sameSite: "lax" as const, path: "/", maxAge: SESSION_TTL_SECONDS };
}
