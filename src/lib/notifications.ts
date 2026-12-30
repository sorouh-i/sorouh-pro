import { randomUUID } from "node:crypto";

type Audience = "manager" | "investor";
type NotificationDb = { notifications?: any[] };
type NotificationInput = {
  sourceId: string;
  audience: Audience;
  investorId?: string;
  category: "financial" | "security" | "document" | "system";
  type: string;
  event: string;
  title: string;
  description?: string;
  href: string;
  createdAt?: string;
};

export function notificationIdFor(sourceId: string, audience: Audience, event: string): string {
  const safeSource = String(sourceId).replace(/[^a-zA-Z0-9_.:-]/g, "_").slice(0, 150);
  return `N-EVT-${safeSource}-${audience}-${event}`.slice(0, 240);
}

/** Append a durable, idempotent notification event inside the same DB mutation as its source change. */
export function appendNotification(db: NotificationDb, input: NotificationInput): string {
  db.notifications = db.notifications || [];
  const id = notificationIdFor(input.sourceId, input.audience, input.event);
  if (!db.notifications.some((item) => item?.id === id)) {
    db.notifications.push({
      id, eventId: randomUUID(), audience: input.audience,
      ...(input.audience === "investor" && input.investorId ? { investorId: input.investorId } : {}),
      category: input.category, type: input.type, title: input.title,
      description: String(input.description || "").slice(0, 500), href: input.href,
      createdAt: input.createdAt || new Date().toISOString(), read: false, sourceId: input.sourceId,
    });
  }
  return id;
}
