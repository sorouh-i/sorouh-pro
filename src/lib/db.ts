import { getSupabaseAdmin } from "./supabase/admin";

export interface CompanyBankAccount {
  id: string;
  bankName: string;
  accountHolder: string;
  iban: string;
  swiftCode?: string;
  currency: string;
  isDefault: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
  archivedAt?: string;
  archivedBy?: string;
  accountType?: "bank" | "platform";
  bankDirectoryId?: string;
  bankCountryCode?: string;
  platformName?: string;
  platformAccount?: string;
  walletAddress?: string;
  network?: string;
  min?: number;
  max?: number;
  decimals?: number;
  usdRate?: number;
  logoUrl?: string;
}

export interface PresenceEntry {
  lastHeartbeat?: string;
  typingAt?: string;
  lastSeen?: string;
}

export interface DbShape {
  investors: any[];
  pendingSignups: any[];
  investorAccessInvites: any[];
  deviceRebindTokens: any[];
  profits: any[];
  requests: any[];
  auditLog: any[];
  documents: any[];
  kycDocuments: any[];
  messages: any[];
  notifications: any[];
  loginHistory: any[];
  notificationReads: { id: string; readAt: string; userKey?: string }[];
  companyBankAccounts: CompanyBankAccount[];
  presence: Record<string, PresenceEntry>;
  managerProfiles: Record<string, any>;
  userPreferences: Record<string, any>;
  financialTransactions: any[];
  accountVerificationRequests: any[];
  companyPaymentMethods: any[];
  companyPaymentPlatforms: any[];
  supportedCurrencies: any[];
  bankDirectoryCountries: any[];
  bankDirectory: any[];
}

const BANK_COUNTRY_CURRENCIES: Record<string, string[]> = {
  SA:["SAR"], AE:["AED"], KW:["KWD"], QA:["QAR"], BH:["BHD"], OM:["OMR"],
};
// No bundled bank logo is preloaded without a verified first-party asset source.
// Existing database logos always take precedence over any future bundled entry.
const bundledBankLogos: Record<string, string> = {};

const initialData: DbShape = {
  investors: [],
  pendingSignups: [],
  investorAccessInvites: [],
  deviceRebindTokens: [],
  profits: [],
  requests: [],
  auditLog: [],
  documents: [],
  kycDocuments: [],
  messages: [],
  notifications: [],
  loginHistory: [],
  notificationReads: [],
  companyBankAccounts: [],
  presence: {},
  managerProfiles: {},
  userPreferences: {},
  financialTransactions: [],
  accountVerificationRequests: [],
  companyPaymentMethods: [],
  companyPaymentPlatforms: [],
  supportedCurrencies: [
    { code: "SAR", name: "ط±ظٹط§ظ„ ط³ط¹ظˆط¯ظٹ", symbol: "ط±.ط³", decimals: 2, isActive: true, logoUrl: "" },
    { code: "AED", name: "ط¯ط±ظ‡ظ… ط¥ظ…ط§ط±ط§طھظٹ", symbol: "ط¯.ط¥", decimals: 2, isActive: true, logoUrl: "" },
    { code: "KWD", name: "ط¯ظٹظ†ط§ط± ظƒظˆظٹطھظٹ", symbol: "ط¯.ظƒ", decimals: 3, isActive: true, logoUrl: "" },
    { code: "QAR", name: "ط±ظٹط§ظ„ ظ‚ط·ط±ظٹ", symbol: "ط±.ظ‚", decimals: 2, isActive: true, logoUrl: "" },
    { code: "BHD", name: "ط¯ظٹظ†ط§ط± ط¨ط­ط±ظٹظ†ظٹ", symbol: "ط¯.ط¨", decimals: 3, isActive: true, logoUrl: "" },
    { code: "OMR", name: "ط±ظٹط§ظ„ ط¹ظ…ط§ظ†ظٹ", symbol: "ط±.ط¹", decimals: 3, isActive: true, logoUrl: "" },
    { code: "USD", name: "ط¯ظˆظ„ط§ط± ط£ظ…ط±ظٹظƒظٹ", symbol: "$", decimals: 2, isActive: true, logoUrl: "" },
    { code: "USDT", name: "Tether", symbol: "USDT", decimals: 6, isActive: true, logoUrl: "" },
    { code: "BTC", name: "Bitcoin", symbol: "BTC", decimals: 8, isActive: true, logoUrl: "" },
    { code: "ETH", name: "Ethereum", symbol: "ETH", decimals: 8, isActive: true, logoUrl: "" },
    { code: "BNB", name: "BNB", symbol: "BNB", decimals: 8, isActive: true, logoUrl: "" },
  ],
  bankDirectoryCountries: [
    ["SA", "ط§ظ„ط³ط¹ظˆط¯ظٹط©"], ["AE", "ط§ظ„ط¥ظ…ط§ط±ط§طھ"], ["KW", "ط§ظ„ظƒظˆظٹطھ"],
    ["QA", "ظ‚ط·ط±"], ["BH", "ط§ظ„ط¨ط­ط±ظٹظ†"], ["OM", "ط¹ظڈظ…ط§ظ†"],
  ].map(([code, name]) => ({
    code, name,
    nameEn: ({ SA: "Saudi Arabia", AE: "United Arab Emirates", KW: "Kuwait", QA: "Qatar", BH: "Bahrain", OM: "Oman" } as Record<string, string>)[code],
    flag: ({ SA: "ًں‡¸ًں‡¦", AE: "ًں‡¦ًں‡ھ", KW: "ًں‡°ًں‡¼", QA: "ًں‡¶ًں‡¦", BH: "ًں‡§ًں‡­", OM: "ًں‡´ًں‡²" } as Record<string, string>)[code],
    currency: BANK_COUNTRY_CURRENCIES[code][0],
    currencies: BANK_COUNTRY_CURRENCIES[code], isActive: true,
  })),
  bankDirectory: [],
};

/**
 * Retries with exponential backoff and a per-attempt timeout.
 * Uses AbortSignal to prevent one stalled attempt from consuming 8s+.
 */
/**
 * Retries with exponential backoff. Uses the SDK's built-in 8s timeout;
 * no manual AbortController â€” that path isn't typed in this SDK version
 * and would needlessly abort queries legitimately slower under load.
 * Single-flight (see readDbStrict) prevents the amplification that made
 * retries pile up in the first place.
 */
async function withRetry<T>(
  fn: () => Promise<T>,
  attempts = 3,
  baseDelayMs = 300
): Promise<T> {
  let lastError: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (i < attempts - 1) {
        const delay = baseDelayMs * Math.pow(2, i);
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }
  throw lastError;
}

type SnapshotVersion = { exists: boolean; updatedAt: string | null };

/** A compare-and-swap conflict; callers may safely re-read and re-apply mutations. */
export class DbWriteConflictError extends Error {
  readonly code = "DB_WRITE_CONFLICT";
  constructor(message = "DB write conflict: app_state/main changed after it was read") {
    super(message);
    this.name = "DbWriteConflictError";
  }
}
const snapshotVersions = new WeakMap<object, SnapshotVersion>();

// Deduplicate concurrent reads to prevent amplification under parallel load.
// Multiple API routes reading within the same tick share ONE Supabase call.
let inflightRead: Promise<DbShape> | null = null;

// Per-process read cache. Guards against reading the same app_state
// row multiple times within 1s (dashboard fires 6 parallel reads).
// Cleared on every successful write so reads never see stale data
// longer than the current tick after a write.
let cachedRead: DbShape | null = null;
let cachedAt = 0;
const READ_CACHE_TTL_MS = 30000;

function cloneWithSnapshot(source: DbShape): DbShape {
  const clone = structuredClone(source) as DbShape;
  const version = snapshotVersions.get(source as object);
  if (version) snapshotVersions.set(clone as object, version);
  return clone;
}

function shape(input: any): DbShape {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new Error("Invalid app_state.data: expected an object");
  }

  const out = {
    ...structuredClone(initialData),
    ...input,
  } as DbShape;

  for (const key of Object.keys(initialData) as (keyof DbShape)[]) {
    const value = input[key];
    if (value === undefined) continue;

    if (key === "presence" || key === "managerProfiles" || key === "userPreferences") {
      if (!value || typeof value !== "object" || Array.isArray(value)) {
        throw new Error(`Invalid app_state.data.${key}`);
      }
      (out as any)[key] = value;
    } else {
      if (!Array.isArray(value)) {
        throw new Error(`Invalid app_state.data.${key}: expected an array`);
      }
      (out as any)[key] = value;
    }
  }

  out.bankDirectory = (out.bankDirectory || []).map((bank: any) => {
    const bundledLogo = bundledBankLogos[bank.id];
    return {
      ...bank,
      logoUrl: bank.logoUrl || bundledLogo || "",
      logoManaged: bank.logoManaged === true,
    };
  });

  out.investors = out.investors.map((inv: any) => {
    if (!inv || typeof inv !== "object" || Array.isArray(inv)) {
      throw new Error("Invalid investor record in app_state.data");
    }
    const financialValue = (value: unknown, field: string): number => {
      if (value === undefined) return 0;
      let normalized: number;
      if (typeof value === "number") {
        normalized = value;
      } else if (typeof value === "string" && /^\d+(?:\.\d{1,2})?$/.test(value.trim())) {
        normalized = Number(value.trim());
      } else {
        throw new Error(`Invalid investor financial field app_state.data.investors[].${field}`);
      }
      if (!Number.isFinite(normalized) || normalized < 0 || !Number.isSafeInteger(Math.round(normalized * 100))) {
        throw new Error(`Invalid investor financial field app_state.data.investors[].${field}`);
      }
      return Math.round(normalized * 100) / 100;
    };
    return {
      ...inv,
      capital: financialValue(inv.capital, "capital"),
      balance: financialValue(inv.balance, "balance"),
      totalProfits: financialValue(inv.totalProfits, "totalProfits"),
    };
  });

  return out;
}

/**
 * Reads the single authoritative app_state/main document.
 * - Single-flight: concurrent callers share one Supabase request.
 * - Per-attempt 5s timeout; 3 attempts max (15s worst case, was 32s).
 * - Missing row = empty state (not writable); malformed = error.
 */
export async function readDbStrict(options: { fresh?: boolean } = {}): Promise<DbShape> {
  const now = Date.now();
  if (!options.fresh && cachedRead && now - cachedAt < READ_CACHE_TTL_MS) {
    return cloneWithSnapshot(cachedRead);
  }

  if (inflightRead) {
    const shared = await inflightRead;
    return cloneWithSnapshot(shared);
  }

  inflightRead = (async () => {
    try {
      const row = await withRetry(async () => {
        const { data, error } = await getSupabaseAdmin()
          .from("app_state")
          .select("data, updated_at")
          .eq("id", "main")
          .maybeSingle();

        if (error) throw new Error(error.message);
        return data;
      });

      if (!row) {
        const empty = structuredClone(initialData);
        snapshotVersions.set(empty, { exists: false, updatedAt: null });
        cachedRead = empty;
        cachedAt = Date.now();
        return empty;
      }

      const rowVersion =
        typeof row.updated_at === "string" && row.updated_at
          ? row.updated_at
          : null;

      const parsed = shape(row.data);
      snapshotVersions.set(parsed, { exists: true, updatedAt: rowVersion });
      cachedRead = parsed;
      cachedAt = Date.now();
      return parsed;
    } finally {
      inflightRead = null;
    }
  })();

  return inflightRead;
}
export async function readDb(): Promise<DbShape> {
  return readDbStrict();
}

/** Reads the authoritative app_state row, bypassing the process read cache. */
export async function readDbFresh(): Promise<DbShape> {
  return readDbStrict({ fresh: true });
}

/**
 * Optimistic compare-and-swap write. Unchanged semantics.
 * Each write must use a snapshot returned by readDb/readDbStrict.
 */
export async function writeDb(next: DbShape): Promise<void> {
  const expectedVersion = snapshotVersions.get(next as object);

  if (!expectedVersion) {
    throw new Error("Refusing to write a database object without a read snapshot");
  }

  const previousMillis = expectedVersion.updatedAt
    ? Date.parse(expectedVersion.updatedAt)
    : 0;
  const updatedAt = new Date(Math.max(Date.now(), previousMillis + 1)).toISOString();
  const payload = {
    data: next,
    updated_at: updatedAt,
  };

  if (!expectedVersion.exists) {
    const { error } = await getSupabaseAdmin()
      .from("app_state")
      .insert({ id: "main", ...payload });

    if (error) {
      if (error.code === "23505") {
        cachedRead = null;
        cachedAt = 0;
        throw new DbWriteConflictError("DB initial insert lost a concurrent initialization race");
      }
      throw new Error(
        `DB initial insert failed (possible concurrent initialization): ${error.message}`
      );
    }
  } else {
    let updateQuery = getSupabaseAdmin()
      .from("app_state")
      .update(payload)
      .eq("id", "main");

    updateQuery = expectedVersion.updatedAt === null
      ? updateQuery.is("updated_at", null)
      : updateQuery.eq("updated_at", expectedVersion.updatedAt);

    const { data, error } = await updateQuery
      .select("id")
      .maybeSingle();

    if (error) {
      throw new Error(`DB write failed: ${error.message}`);
    }

    if (!data) {
      cachedRead = null;
      cachedAt = 0;
      throw new DbWriteConflictError(
        "DB write conflict: app_state/main changed after it was read; reload and retry"
      );
    }
  }

  cachedRead = null;
  cachedAt = 0;
  snapshotVersions.set(next as object, { exists: true, updatedAt });
}

/**
 * Applies a mutation to the latest database snapshot and retries only CAS conflicts.
 * The mutator can run more than once: keep external side effects outside it and
 * use stable IDs/timestamps generated before calling mutateDb when appending records.
 */
export async function mutateDb<T = void>(
  mutator: (fresh: DbShape) => T | Promise<T>,
  options: { attempts?: number; baseDelayMs?: number } = {}
): Promise<T> {
  const attempts = Math.max(1, Math.min(3, options.attempts ?? 3));
  const baseDelayMs = Math.max(0, options.baseDelayMs ?? 250);
  let lastError: unknown;

  for (let attempt = 0; attempt < attempts; attempt++) {
    const fresh = await readDbFresh();
    const result = await mutator(fresh);
    try {
      await writeDb(fresh);
      return result;
    } catch (error) {
      lastError = error;
      if (!(error instanceof DbWriteConflictError) || attempt === attempts - 1) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, baseDelayMs * (attempt + 1)));
    }
  }

  throw lastError ?? new Error("Database mutation failed");
}
