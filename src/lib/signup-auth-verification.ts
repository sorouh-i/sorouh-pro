export type SignupAuthUser = {
  id: string;
  email?: string | null;
  email_confirmed_at?: string | null;
};

type AuthAdmin = {
  getUserById(id: string): Promise<{ data?: { user?: SignupAuthUser | null }; error?: unknown }>;
  listUsers(options: { page: number; perPage: number }): Promise<{ data?: { users?: SignupAuthUser[] | null }; error?: unknown }>;
};

export class SignupAuthLookupError extends Error {
  readonly cause?: unknown;

  constructor(message: string, cause?: unknown) {
    super(message);
    this.name = "SignupAuthLookupError";
    this.cause = cause;
  }
}

export function normalizeSignupEmail(value: unknown): string {
  return String(value ?? "").trim().toLowerCase();
}

/**
 * Resolve the Auth user created by the browser signup flow.
 * Prefer the returned user ID, but recover by exact normalized email if the ID
 * lookup fails or returns a mismatched record. Never match by partial email.
 */
export async function resolveSignupAuthUser(
  admin: AuthAdmin,
  suppliedUserId: string,
  expectedEmail: string,
): Promise<SignupAuthUser | null> {
  const email = normalizeSignupEmail(expectedEmail);
  const id = suppliedUserId.trim();
  let idLookupError: unknown;

  if (id) {
    try {
      const result = await admin.getUserById(id);
      const user = result.data?.user;
      if (!result.error && user && normalizeSignupEmail(user.email) === email) return user;
      idLookupError = result.error ?? (user ? new Error("Auth user email mismatch") : null);
    } catch (error) {
      idLookupError = error;
    }
  }

  // Fallback is exact email only and only returns the Auth record; confirmation
  // state is checked by the caller before creating/updating a pending signup.
  for (let page = 1; page <= 20; page += 1) {
    let result;
    try {
      result = await admin.listUsers({ page, perPage: 1000 });
    } catch (error) {
      throw new SignupAuthLookupError("Supabase Auth user search failed", error);
    }
    if (result.error) {
      throw new SignupAuthLookupError("Supabase Auth user search failed", result.error);
    }
    const users = result.data?.users ?? [];
    const match = users.find((user) => normalizeSignupEmail(user.email) === email);
    if (match) return match.id === id ? match : null;
    if (users.length < 1000) return null;
  }

  if (idLookupError) {
    throw new SignupAuthLookupError("Supabase Auth lookup could not be completed", idLookupError);
  }
  return null;
}
