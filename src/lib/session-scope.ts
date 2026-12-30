/** Stable browser cache namespace for one authenticated identity. */
export function normalizeSessionScope(scope: unknown): string {
  const value = String(scope ?? "").trim().toLowerCase();
  return value || "anonymous";
}

export function createLiveDataCacheKey(scope: unknown, url: string): string {
  return `${normalizeSessionScope(scope)}::${url}`;
}

export function createUserScopedStorageKey(key: string, scope: unknown): string {
  return `${key}:${encodeURIComponent(normalizeSessionScope(scope))}`;
}

/** Resolve an investor row against the authenticated Supabase identity. */
export function resolveInvestorForSession<T extends { email?: string; supabaseUserId?: string }>(
  investors: T[],
  identity: { email: string; supabaseId?: string },
): T | undefined {
  const email = String(identity.email || "").trim().toLowerCase();
  if (!email) return undefined;
  const emailMatch = investors.find((item) => String(item.email || "").trim().toLowerCase() === email);
  if (identity.supabaseId) {
    const idMatch = investors.find((item) =>
      item.supabaseUserId === identity.supabaseId &&
      String(item.email || "").trim().toLowerCase() === email
    );
    if (idMatch) return idMatch;
    // Never bind a Supabase identity to an email row already owned by a
    // different Auth user. A missing link remains compatible with legacy rows.
    if (emailMatch?.supabaseUserId && emailMatch.supabaseUserId !== identity.supabaseId) return undefined;
  }
  return emailMatch;
}
