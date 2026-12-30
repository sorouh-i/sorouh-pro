import { randomInt } from "node:crypto";

/** Private, immutable account identifier. IDs are reserved forever, including cancelled invites. */
export type PublicIdRecord = { publicUserId?: string; email?: string; [key: string]: any };

function validId(value: unknown): value is string {
  return typeof value === "string" && /^\d{10}$/.test(value);
}

export function collectPublicUserIds(db: any): Set<string> {
  const used = new Set<string>((Array.isArray(db.publicUserIds) ? db.publicUserIds : []).filter(validId));
  for (const item of [...(db.investors || []), ...(db.pendingSignups || [])]) {
    if (validId(item?.publicUserId)) used.add(item.publicUserId);
  }
  for (const profile of Object.values(db.managerProfiles || {}) as any[]) {
    if (validId(profile?.publicUserId)) used.add(profile.publicUserId);
  }
  return used;
}

export function reservePublicUserId(db: any): string {
  db.publicUserIds = Array.isArray(db.publicUserIds) ? db.publicUserIds : [];
  const used = collectPublicUserIds(db);
  // 9 billion possible values; bounded retries protect against corrupt/exhausted data.
  for (let attempt = 0; attempt < 100; attempt++) {
    const candidate = String(randomInt(1_000_000_000, 10_000_000_000));
    if (!used.has(candidate)) {
      db.publicUserIds.push(candidate);
      return candidate;
    }
  }
  throw new Error("PUBLIC_USER_ID_ALLOCATION_FAILED");
}

/** Idempotent legacy migration. Manager mirror and managerProfiles share one identifier. */
export function ensurePublicUserIds(db: any): void {
  db.publicUserIds = Array.isArray(db.publicUserIds) ? db.publicUserIds : [];
  const used = collectPublicUserIds(db);
  const assign = (record: any) => {
    if (validId(record?.publicUserId)) return record.publicUserId;
    const id = reservePublicUserId(db);
    record.publicUserId = id;
    used.add(id);
    return id;
  };

  for (const investor of db.investors || []) assign(investor);
  for (const pending of db.pendingSignups || []) {
    if (pending?.acceptedAt) {
      const account = (db.investors || []).find((item: any) =>
        String(item.email || "").trim().toLowerCase() === String(pending.email || "").trim().toLowerCase()
      );
      if (account) {
        if (validId(pending.publicUserId) && validId(account.publicUserId) && pending.publicUserId !== account.publicUserId) {
          throw new Error("PUBLIC_USER_ID_COLLISION");
        }
        pending.publicUserId = account.publicUserId || assign(account);
        continue;
      }
    }
    assign(pending);
  }

  db.managerProfiles = db.managerProfiles || {};
  for (const [key, profile] of Object.entries(db.managerProfiles) as [string, any][]) {
    const email = String(profile?.email || key).trim().toLowerCase();
    const mirror = (db.investors || []).find((item: any) =>
      String(item.email || "").trim().toLowerCase() === email
    );
    if (mirror) {
      if (validId(profile.publicUserId) && profile.publicUserId !== mirror.publicUserId) {
        throw new Error("PUBLIC_USER_ID_COLLISION");
      }
      profile.publicUserId = mirror.publicUserId || assign(mirror);
    } else {
      assign(profile);
    }
  }

  // Retain every known ID permanently; cancelled/expired invitation reservations are tombstones.
  for (const id of used) if (!db.publicUserIds.includes(id)) db.publicUserIds.push(id);
  for (const record of [...(db.investors || []), ...(db.pendingSignups || []), ...Object.values(db.managerProfiles || {})] as any[]) {
    if (validId(record?.publicUserId) && !db.publicUserIds.includes(record.publicUserId)) {
      db.publicUserIds.push(record.publicUserId);
    }
  }
  assertUniquePublicUserIds(db);
}

export function assertUniquePublicUserIds(db: any): void {
  const seen = new Map<string, string>();
  const records = [
    ...(db.investors || []).map((x: any) => ({ record: x, key: `investor:${x.id}` })),
    ...(db.pendingSignups || []).filter((x: any) => !x.acceptedAt).map((x: any) => ({ record: x, key: `pending:${x.id}` })),
  ];
  for (const [email, record] of Object.entries(db.managerProfiles || {}) as [string, any][]) {
    const mirror = (db.investors || []).find((x: any) =>
      String(x.email || "").toLowerCase() === String(email).toLowerCase()
    );
    if (!mirror) records.push({ record, key: `manager:${email}` });
  }
  for (const { record, key } of records) {
    if (!validId(record?.publicUserId)) throw new Error("PUBLIC_USER_ID_INVALID");
    const prior = seen.get(record.publicUserId);
    if (prior && prior !== key) throw new Error("PUBLIC_USER_ID_COLLISION");
    seen.set(record.publicUserId, key);
  }
}
