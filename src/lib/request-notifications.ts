import { randomUUID } from "node:crypto";

type NotificationDb = { notifications?: any[] };

type RequestLike = { id: string; investorId: string; investorName?: string; amount?: number; originalAmount?: number; originalCurrency?: string; type?: string };

export function appendRequestNotification(
  db: NotificationDb,
  request: RequestLike,
  audience: "manager" | "investor",
  event: string,
  title: string,
  description: string,
  href: string,
  createdAt: string,
) {
  db.notifications = db.notifications || [];
  const id = `N-REQ-${request.id}-${audience}-${event}`;
  if (db.notifications.some((item) => item?.id === id)) return;
  db.notifications.push({
    id, eventId: randomUUID(), audience, investorId: audience === "investor" ? request.investorId : undefined,
    category: "financial", type: "request", title, description, href, createdAt,
    requestId: request.id, read: false,
  });
}
