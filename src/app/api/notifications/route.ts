export const dynamic = "force-dynamic";
export const revalidate = 0;

import { NextResponse } from "next/server";
import { readDb, mutateDb } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";
import { applyNotificationReadState, deduplicateNotifications, filterNotificationsForPreferences, mergeNotificationReadMarkers } from "@/lib/notification-preferences";
import { notificationIdFor } from "@/lib/notifications";

type NotificationCategory = "financial" | "security" | "document" | "system";

type BuiltNotification = {
  id: string;
  category: NotificationCategory;
  type: string;
  title: string;
  description: string;
  href: string;
  createdAt: string;
  read: boolean;
  readAt?: string;
};

function buildManagerNotifications(db: any): BuiltNotification[] {
  const list: BuiltNotification[] = [];

  (db.requests || [])
    .filter((r: any) => r.status === "pending")
    .forEach((r: any) => {
      list.push({
        id: `N-${r.id}`,
        category: "financial",
        type: "request",
        title: `طلب ${r.type === "withdraw" ? "سحب" : r.type === "deposit" ? "إيداع" : "جديد"}`,
        description: `${r.investorName} — ${r.amount ? r.amount.toLocaleString("en-US") + " ر.س" : "بدون مبلغ"}`,
        href: `/app/approvals/${r.id}`,
        createdAt: r.createdAt,
        read: false,
      });
    });

  (db.pendingSignups || []).forEach((p: any) => {
    list.push({
      id: `N-SIGNUP-${p.id}`,
      category: "system",
      type: "signup",
      title: "طلب انضمام جديد",
      description: `${p.name} — ${p.email}`,
      href: "/app/investors",
      createdAt: p.date,
      read: false,
    });
  });

  (db.kycDocuments || [])
    .filter((k: any) => k.status === "pending")
    .forEach((k: any) => {
      const inv = (db.investors || []).find((i: any) => i.id === k.investorId);
      list.push({
        id: `N-KYC-${k.id}`,
        category: "security",
        type: "kyc",
        title: "وثيقة KYC بانتظار المراجعة",
        description: `${inv?.name || "مستثمر"} — ${k.fileName}`,
        href: "/app/kyc",
        createdAt: k.uploadedAt,
        read: false,
      });
    });

  (db.messages || [])
    .filter((m: any) => !m.readByManager && m.senderRole === "investor")
    .forEach((m: any) => {
      list.push({
        id: notificationIdFor(String(m.id), "manager", "new-message"),
        category: "system",
        type: "message",
        title: "رسالة جديدة من مستثمر",
        description: `${m.senderName}: ${(m.text || "").slice(0, 60)}...`,
        href: "/app/messages",
        createdAt: m.timestamp,
        read: false,
      });
    });

  // Durable, server-created notification events (for scheduled digests, etc.).
  (db.notifications || []).filter((n: any) => n && n.audience === "manager").forEach((n: any) => {
    list.push({
      id: String(n.id), category: n.category || "system", type: n.type || "system",
      title: String(n.title || "إشعار جديد"), description: String(n.description || ""),
      href: String(n.href || "/app/notifications"), createdAt: String(n.createdAt || n.created_at || ""), read: false,
    });
  });

  return list;
}

function buildInvestorNotifications(db: any, investor: any): BuiltNotification[] {
  const list: BuiltNotification[] = [];

  (db.requests || [])
    .filter((r: any) => r.investorId === investor.id && r.status !== "pending")
    .forEach((r: any) => {
      const isRejected = r.status === "rejected";
      const isExecuted = r.status === "executed";
      const isApproved = r.status === "approved";
      const isDeposit = r.type === "deposit";

      let title = "";
      let description = "";

      if (isRejected) {
        title = "طلبك مرفوض";
        description = r.rejectionReason || "تم رفض الطلب";
      } else if (isExecuted) {
        title = isDeposit ? "تم تأكيد إيداعك" : "تم تنفيذ طلبك";
        description = `${(Number(r.amount) || 0).toLocaleString("en-US")} ر.س — شكراً لك`;
      } else if (isApproved) {
        title = "طلبك معتمد";
        description = `${(Number(r.amount) || 0).toLocaleString("en-US")} ر.س`;
      }

      list.push({
        id: `N-${r.id}`,
        category: "financial",
        type: "status",
        title,
        description,
        href: "/portal/requests",
        createdAt: r.decidedAt || r.createdAt,
        read: false,
      });
    });

  (db.profits || [])
    .filter((p: any) => p.investorId === investor.id)
    .forEach((p: any) => {
      list.push({
        id: `N-${p.id}`,
        category: "financial",
        type: "profit",
        title: "ربح جديد مضاف",
        description: `${(Number(p.amount) || 0).toLocaleString("en-US")} ر.س — ${p.note || "توزيعات"}`,
        href: "/portal/portfolio",
        createdAt: p.date,
        read: false,
      });
    });

  (db.kycDocuments || [])
    .filter((k: any) => k.investorId === investor.id && k.status !== "pending")
    .forEach((k: any) => {
      list.push({
        id: `N-KYC-${k.id}`,
        category: "security",
        type: "kyc",
        title: k.status === "verified" ? "تم توثيق هويتك" : "رفض وثيقة الهوية",
        description:
          k.status === "verified"
            ? "حسابك موثّق بالكامل"
            : k.rejectionReason || "راجع الملف الشخصي",
        href: "/portal/profile",
        createdAt: k.reviewedAt || k.uploadedAt,
        read: false,
      });
    });

  (db.documents || [])
    .filter(
      (d: any) =>
        d.audience === "all" || (d.investorIds || []).includes(investor.id)
    )
    .forEach((d: any) => {
      list.push({
        id: `N-DOC-${d.id}`,
        category: "document",
        type: "document",
        title: "مستند جديد متاح",
        description: d.title,
        href: "/portal/documents",
        createdAt: d.uploadedAt,
        read: false,
      });
    });

  (db.messages || [])
    .filter(
      (m: any) =>
        m.investorId === investor.id &&
        !m.readByInvestor &&
        m.senderRole === "manager"
    )
    .forEach((m: any) => {
      list.push({
        id: notificationIdFor(String(m.id), "investor", "new-message"),
        category: "system",
        type: "message",
        title: "رسالة جديدة من الدعم",
        description: (m.text || "").slice(0, 60) + "...",
        href: "/portal/messages",
        createdAt: m.timestamp,
        read: false,
      });
    });

  // إشعارات المستثمر المُنشأة من الخادم (تذكيرات، تقارير، إلخ).
  // نفلتر على investorId لتفادي تسريب إشعارات لمستثمر آخر.
  (db.notifications || [])
    .filter((n: any) =>
      n && n.audience === "investor" && n.investorId === investor.id
    )
    .forEach((n: any) => {
      list.push({
        id: String(n.id),
        category: n.category || "system",
        type: n.type || "system",
        title: String(n.title || "إشعار جديد"),
        description: String(n.description || ""),
        href: String(n.href || "/portal/notifications"),
        createdAt: String(n.createdAt || n.created_at || ""),
        read: false,
      });
    });

  return list;
}



function buildAll(db: any, user: any): BuiltNotification[] {
  if (user.role === "manager") {
    return buildManagerNotifications(db);
  }
  const investor = (db.investors || []).find((i: any) => i.id === user.investorId);
  if (!investor) return [];
  return buildInvestorNotifications(db, investor);
}

export async function GET(req: Request) {
  const qUrl = new URL(req.url);
  const limitParam = Number(qUrl.searchParams.get("limit") || "50");
  const limit = Math.max(1, Math.min(500, Number.isFinite(limitParam) ? Math.floor(limitParam) : 50));
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!(await hasPermission(user, "notifications", "view"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const db = await readDb();
  const userKey = `${String(user.role || "investor")}:${String(user.email || "").trim().toLowerCase()}`;
  const preferences = {
    newRequest: true, newInvestor: true, weeklyReminder: false,
    financial: true, security: true, document: true, system: true,
    ...(db.userPreferences?.[userKey]?.notifications || {}),
  };
  // Stable source IDs plus this guard ensure repeated source rows/polls never multiply the same event.
  const all = filterNotificationsForPreferences(
    deduplicateNotifications(buildAll(db, user)),
    user.role === "manager" ? "manager" : "investor",
    preferences,
  );
  const withRead = applyNotificationReadState(all, db.notificationReads || [], userKey);

  withRead.sort((a, b) => ((a.createdAt || "") < (b.createdAt || "") ? 1 : -1));
  const totalAll = withRead.length;
  const sliced = withRead.slice(0, limit);

  const rawUnread = sliced.filter((n) => !n.read).length;
  const rawTotal = sliced.length;

  const countsByCategory = {
    financial: sliced.filter((n) => n.category === "financial" && !n.read).length,
    security: sliced.filter((n) => n.category === "security" && !n.read).length,
    document: sliced.filter((n) => n.category === "document" && !n.read).length,
    system: sliced.filter((n) => n.category === "system" && !n.read).length,
  };

  return NextResponse.json(
    {
      notifications: sliced,
      unreadCount: rawUnread,
      totalCount: rawTotal,
      totalAll,
      hasMore: totalAll > rawTotal,
      limit,
      countsByCategory,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function PATCH(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!(await hasPermission(user, "notifications", "update"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "بيانات الطلب غير صالحة" }, { status: 400 });
  }
  const markAll = body.markAll === true;
  const ids = Array.isArray(body.ids)
    ? body.ids.filter((id: unknown): id is string => typeof id === "string" && id.length > 0 && id.length <= 256)
    : [];
  if (!markAll && (ids.length === 0 || ids.length > 100)) {
    return NextResponse.json({ error: "حدد إشعاراً واحداً على الأقل (بحد أقصى 100)" }, { status: 400 });
  }

  const now = new Date().toISOString();
  const userKey = `${String(user.role || "investor")}:${String(user.email || "").trim().toLowerCase()}`;
  let marked = 0;
  await mutateDb((fresh) => {
    const visible = buildAll(fresh, user);
    const visibleIds = new Set(visible.map((n) => n.id));
    const toMark = markAll ? visible.map((n) => n.id) : ids;
    const merged = mergeNotificationReadMarkers(fresh.notificationReads || [], toMark, visibleIds, userKey, now);
    fresh.notificationReads = merged.reads;
    marked = merged.marked;
  });
  return NextResponse.json({ ok: true, marked }, { headers: { "Cache-Control": "no-store" } });
}