const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;

export type TwoFactorAttemptResult = {
  valid: boolean;
  locked: boolean;
  retryAfterSeconds?: number;
};

/** Mutates only the supplied investor record; the caller must persist the DB snapshot. */
export function recordTwoFactorAttempt(
  investor: any,
  isValid: boolean,
  now = Date.now()
): TwoFactorAttemptResult {
  const lockedUntil = Number(investor.twoFALockedUntil || 0);
  if (lockedUntil > now) {
    return {
      valid: false,
      locked: true,
      retryAfterSeconds: Math.ceil((lockedUntil - now) / 1000),
    };
  }

  if (isValid) {
    investor.twoFAFailedAttempts = 0;
    investor.twoFALockedUntil = 0;
    return { valid: true, locked: false };
  }

  const attempts = Math.max(0, Number(investor.twoFAFailedAttempts) || 0) + 1;
  if (attempts >= MAX_FAILED_ATTEMPTS) {
    investor.twoFAFailedAttempts = 0;
    investor.twoFALockedUntil = now + LOCKOUT_MS;
    return { valid: false, locked: true, retryAfterSeconds: Math.ceil(LOCKOUT_MS / 1000) };
  }

  investor.twoFAFailedAttempts = attempts;
  return { valid: false, locked: false };
}
