/** Resolve either a verified investor email or their immutable 10-digit public ID. */
export type LoginInvestorRecord = {
  publicUserId?: unknown;
  email?: unknown;
};

export type LoginIdentifierResolution<T extends LoginInvestorRecord> =
  | { ok: true; email: string; investor: T | null; method: "email" | "publicUserId" }
  | { ok: false; reason: "invalid" | "not_found" | "ambiguous" | "missing_email" };

export function resolveLoginIdentifier<T extends LoginInvestorRecord>(
  identifierInput: unknown,
  investors: T[]
): LoginIdentifierResolution<T> {
  const identifier = typeof identifierInput === "string" ? identifierInput.trim() : "";
  if (!identifier) return { ok: false, reason: "invalid" };

  if (/^\d{10}$/.test(identifier)) {
    const matches = investors.filter((item) => String(item.publicUserId ?? "").trim() === identifier);
    if (matches.length === 0) return { ok: false, reason: "not_found" };
    if (matches.length > 1) return { ok: false, reason: "ambiguous" };
    const email = String(matches[0].email ?? "").trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(email)) return { ok: false, reason: "missing_email" };
    return { ok: true, email, investor: matches[0], method: "publicUserId" };
  }

  const email = identifier.toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) return { ok: false, reason: "invalid" };
  const investor = investors.find((item) => String(item.email ?? "").trim().toLowerCase() === email) ?? null;
  return { ok: true, email, investor, method: "email" };
}
