import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const LEGACY_MANAGER_EMAILS = new Set(["manager@test.com", "admmn@gmail.com"]);

/**
 * Explicit server-side allowlist for manually provisioned manager accounts.
 * Configure MANAGER_EMAILS as a comma- or semicolon-separated list.
 * Never expose this variable with a NEXT_PUBLIC_ prefix.
 */
export function isConfiguredManagerEmail(email: string): boolean {
  const normalized = email.toLowerCase().trim();
  if (!normalized) return false;
  const configured = (process.env.MANAGER_EMAILS || "")
    .split(/[;,\n]/)
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
  return LEGACY_MANAGER_EMAILS.has(normalized) || configured.includes(normalized);
}

export function getRoleFromEmail(email: string): "investor" | "manager" {
  return isConfiguredManagerEmail(email) ? "manager" : "investor";
}

/** New password hashes use scrypt; the legacy SHA-256 format remains verifiable for migration. */
export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const derived = scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
  return `scrypt$${salt.toString("hex")}$${derived.toString("hex")}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  if (typeof stored !== "string" || !stored) return false;
  try {
    if (stored.startsWith("scrypt$")) {
      const [, saltHex, hashHex] = stored.split("$");
      if (!/^[0-9a-f]{32}$/i.test(saltHex || "") || !/^[0-9a-f]{128}$/i.test(hashHex || "")) return false;
      const expected = Buffer.from(hashHex, "hex");
      const actual = scryptSync(password, Buffer.from(saltHex, "hex"), expected.length, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
      return expected.length === actual.length && timingSafeEqual(expected, actual);
    }

    // Legacy format: salt:sha256(salt + password). Used only during migration.
    const separator = stored.indexOf(":");
    if (separator <= 0) return false;
    const salt = stored.slice(0, separator);
    const hash = stored.slice(separator + 1);
    if (!/^[0-9a-f]{64}$/i.test(hash)) return false;
    const expected = Buffer.from(hash, "hex");
    const actual = Buffer.from(createHash("sha256").update(salt + password).digest("hex"), "hex");
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}
