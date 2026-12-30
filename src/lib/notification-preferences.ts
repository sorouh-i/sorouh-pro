export const DEFAULT_PREFERENCES = {
  theme: "light",
  textSize: "medium",
  animations: true,
  brandName: "صروح الاستثمار",
  appLock: false,
  autoSync: true,
  dataSaver: false,
  developerMode: false,
  notifications: {
    newRequest: true,
    newInvestor: true,
    weeklyReminder: false,
    financial: true,
    security: true,
    document: true,
    system: true,
  },
  accentColor: "#10b981",
} as const;

export type NotificationPreferenceKey = keyof typeof DEFAULT_PREFERENCES.notifications;
export type NotificationRole = "investor" | "manager";
export type NotificationLike = {
  id: string;
  category: string;
  type: string;
  read: boolean;
  readAt?: string;
  [key: string]: unknown;
};
export type NotificationReadMarker = { id: string; readAt: string; userKey?: string };

const ALLOWED = new Set(Object.keys(DEFAULT_PREFERENCES));

export function sanitizePreferences(input: unknown, current: unknown = {}) {
  const safeInput = input && typeof input === "object" && !Array.isArray(input)
    ? input as Record<string, unknown>
    : {};
  const safeCurrent = current && typeof current === "object" && !Array.isArray(current)
    ? current as Record<string, unknown>
    : {};
  const out: Record<string, any> = { ...DEFAULT_PREFERENCES, ...safeCurrent };
  const existingNotifications = safeCurrent.notifications && typeof safeCurrent.notifications === "object" && !Array.isArray(safeCurrent.notifications)
    ? safeCurrent.notifications as Record<string, unknown>
    : {};
  out.notifications = { ...DEFAULT_PREFERENCES.notifications };
  for (const flag of Object.keys(DEFAULT_PREFERENCES.notifications) as NotificationPreferenceKey[]) {
    if (typeof existingNotifications[flag] === "boolean") {
      out.notifications[flag] = existingNotifications[flag];
    }
  }

  for (const key of Object.keys(safeInput)) {
    if (!ALLOWED.has(key)) continue;
    const value = safeInput[key];
    if (key === "notifications" && value && typeof value === "object" && !Array.isArray(value)) {
      const next = { ...DEFAULT_PREFERENCES.notifications, ...out.notifications };
      for (const flag of Object.keys(next) as NotificationPreferenceKey[]) {
        if (typeof (value as Record<string, unknown>)[flag] === "boolean") {
          next[flag] = (value as Record<string, boolean>)[flag];
        }
      }
      out.notifications = next;
    } else if (key === "theme" && ["light", "dark", "system"].includes(value as string)) {
      out.theme = value;
    } else if (key === "textSize" && ["small", "medium", "large"].includes(value as string)) {
      out.textSize = value;
    } else if (["animations", "appLock", "autoSync", "dataSaver", "developerMode"].includes(key) && typeof value === "boolean") {
      out[key] = value;
    } else if (key === "brandName" && typeof value === "string" && value.trim().length > 0 && value.trim().length <= 60) {
      out.brandName = value.trim();
    } else if (key === "accentColor" && typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value)) {
      out.accentColor = value;
    }
  }
  return out;
}

export function deduplicateNotifications<T extends { id: string }>(items: T[]): T[] {
  return Array.from(new Map(items.map((item) => [item.id, item])).values());
}

export function filterNotificationsForPreferences<T extends { category: string; type: string }>(
  items: T[],
  role: NotificationRole,
  notifications: Partial<Record<NotificationPreferenceKey, boolean>> = {},
): T[] {
  const preferences = { ...DEFAULT_PREFERENCES.notifications, ...notifications };
  return items.filter((item) => {
    if (preferences[item.category as "financial" | "security" | "document" | "system"] === false) return false;
    if (role === "manager" && item.type === "request" && preferences.newRequest === false) return false;
    if (role === "manager" && item.type === "signup" && preferences.newInvestor === false) return false;
    if (role === "manager" && item.type === "weekly-reminder" && preferences.weeklyReminder === false) return false;
    return true;
  });
}

export function applyNotificationReadState<T extends { id: string; read: boolean; readAt?: string }>(
  items: T[],
  reads: NotificationReadMarker[],
  userKey: string,
): T[] {
  const readMap = new Map(
    reads.filter((marker) => marker.userKey === userKey).map((marker) => [String(marker.id), String(marker.readAt)]),
  );
  return items.map((item) => {
    const readAt = readMap.get(item.id);
    return { ...item, read: !!readAt, readAt };
  });
}

export function mergeNotificationReadMarkers(
  existing: NotificationReadMarker[],
  ids: string[],
  visibleIds: Set<string>,
  userKey: string,
  readAt: string,
): { reads: NotificationReadMarker[]; marked: number } {
  const reads = new Map<string, NotificationReadMarker>();
  for (const marker of existing) {
    if (!marker || typeof marker.id !== "string" || typeof marker.readAt !== "string") continue;
    const key = `${marker.userKey || "legacy"}|${marker.id}`;
    reads.set(key, { id: marker.id, readAt: marker.readAt, ...(marker.userKey ? { userKey: marker.userKey } : {}) });
  }
  let marked = 0;
  for (const id of ids) {
    const key = `${userKey}|${id}`;
    if (visibleIds.has(id) && !reads.has(key)) {
      reads.set(key, { id, readAt, userKey });
      marked++;
    }
  }
  return { reads: Array.from(reads.values()), marked };
}
