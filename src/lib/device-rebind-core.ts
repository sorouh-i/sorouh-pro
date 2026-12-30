import { createHash, timingSafeEqual } from "node:crypto";

export type DeviceRebindTokenRecord = {
  tokenHash: string;
  expiresAt?: string | null;
  usedAt?: string | null;
  revokedAt?: string | null;
  id?: string;
};

export function hashDeviceToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function matchesDeviceToken(token: string, expectedHash: string): boolean {
  if (!token || !expectedHash) return false;
  const actual = Buffer.from(hashDeviceToken(token), "hex");
  const expected = Buffer.from(expectedHash, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function isDeviceRebindTokenUsable(record: DeviceRebindTokenRecord | null | undefined, nowMs = Date.now()): boolean {
  if (!record || record.usedAt || record.revokedAt || !record.expiresAt) return false;
  const expiry = Date.parse(record.expiresAt);
  return Number.isFinite(expiry) && expiry > nowMs;
}

export function consumeDeviceRebindToken(
  record: DeviceRebindTokenRecord,
  investor: Record<string, any>,
  newDeviceHash: string,
  nowIso: string,
): void {
  if (!isDeviceRebindTokenUsable(record, Date.parse(nowIso))) throw new Error("TOKEN_INVALID_OR_EXPIRED");
  record.usedAt = nowIso;
  (record as any).usedBy = "self-confirmed";
  investor.deviceBindingHash = newDeviceHash;
  investor.deviceBoundAt = nowIso;
  investor.sessionRevokedAt = nowIso;
  investor.deviceRebindAt = nowIso;
  investor.deviceRebindTokenId = record.id;
}
