
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";
import { readDb, mutateDb } from "@/lib/db";
import { appendNotification, notificationIdFor } from "@/lib/notifications";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function findInvestor(db: any, user: any): any | null {
  const investors = db.investors || [];

  if (user.investorId) {
    const byId = investors.find((i: any) => i.id === user.investorId);
    if (byId) return byId;
  }

  const email = (user.email || "").toLowerCase().trim();

  if (email) {
    const byEmail = investors.find(
      (i: any) => (i.email || "").toLowerCase().trim() === email
    );

    if (byEmail) return byEmail;
  }

  return null;
}

const mutationOptions = {
  attempts: 8,
  baseDelayMs: 60,
};

// ═══════════════════════════════════════════
// GET - جلب الرسائل وحالة الاتصال
// ═══════════════════════════════════════════

export async function GET() {
  const user = await getSessionUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!(await hasPermission(user, "messages", "view"))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let db = await readDb();
  const now = Date.now();

  // تنظيف الرسائل المنتهية الصلاحية دون الكتابة على نسخة قديمة.
  const hasExpiredMessages = (db.messages || []).some((m: any) => {
    if (!m.expiresAt) return false;

    const expiry = new Date(m.expiresAt).getTime();

    return Number.isFinite(expiry) && expiry <= now;
  });

  if (hasExpiredMessages) {
    await mutateDb((fresh) => {
      fresh.messages = (fresh.messages || []).filter((m: any) => {
        if (!m.expiresAt) return true;

        const expiry = new Date(m.expiresAt).getTime();

        // الإبقاء على الرسائل ذات تاريخ انتهاء غير صالح
        // حتى لا يؤدي خطأ في التاريخ إلى حذف رسالة.
        if (!Number.isFinite(expiry)) return true;

        return expiry > Date.now();
      });
    }, mutationOptions);

    // إعادة القراءة للحصول على أحدث حالة بعد التنظيف.
    db = await readDb();
  }

  const sortedMessages = [...(db.messages || [])].sort(
    (a: any, b: any) =>
      (a.timestamp || "").localeCompare(b.timestamp || "")
  );

  const isManager = user.role === "manager";

  // حالة الاتصال ومؤشر الكتابة.
  const presenceMap: Record<
    string,
    { online: boolean; lastSeen: string; typing: boolean }
  > = {};

  const presence = db.presence || {};

  const TYPING_WINDOW_MS = 5000;
  const ONLINE_WINDOW_MS = 60000;

  Object.entries(presence).forEach(([email, data]: [string, any]) => {
    const investorRecord = (db.investors || []).find(
      (i: any) => (i.email || "").toLowerCase() === email
    );

    const managerRecord = (db.investors || []).find(
      (item: any) => String(item.email || "").toLowerCase() === email
    ) || (db.managerProfiles || {})[email];
    const hidden = investorRecord?.hideOnline === true || managerRecord?.hideOnline === true;

    const heartbeatTime = data.lastHeartbeat
      ? new Date(data.lastHeartbeat).getTime()
      : 0;

    const typingTime = data.typingAt
      ? new Date(data.typingAt).getTime()
      : 0;

    presenceMap[email] = {
      online: hidden
        ? false
        : heartbeatTime > 0 &&
          now - heartbeatTime < ONLINE_WINDOW_MS,

      lastSeen: hidden
        ? ""
        : data.lastHeartbeat || data.lastSeen || "",

      typing: hidden
        ? false
        : typingTime > 0 &&
          now - typingTime < TYPING_WINDOW_MS,
    };
  });

  if (isManager) {
    const managerRecord = (db.investors || []).find(
      (i: any) =>
        (i.email || "").toLowerCase() ===
        (user.email || "").toLowerCase()
    );

    return NextResponse.json(
      {
        messages: sortedMessages,
        investors: db.investors || [],
        isManager: true,
        presence: presenceMap,
        manager: managerRecord
          ? {
              name: managerRecord.name,
              avatar: managerRecord.avatar || null,
            }
          : {
              name: "Manager",
              avatar: null,
            },
      },
      {
        headers: { "Cache-Control": "no-store" },
      }
    );
  }

  const investor = findInvestor(db, user);

  if (!investor) {
    return NextResponse.json(
      {
        messages: [],
        investor: null,
        warning: "لم يتم العثور على حساب مستثمر مطابق.",
      },
      {
        headers: { "Cache-Control": "no-store" },
      }
    );
  }

  const myMessages = sortedMessages.filter(
    (m: any) => m.investorId === investor.id
  );

  return NextResponse.json(
    {
      messages: myMessages,
      investor: {
        id: investor.id,
        name: investor.name,
        email: investor.email,
        avatar: investor.avatar || null,
      },
      presence: presenceMap,
    },
    {
      headers: { "Cache-Control": "no-store" },
    }
  );
}

// ═══════════════════════════════════════════
// POST - إرسال رسالة
// ═══════════════════════════════════════════

export async function POST(req: Request) {
  const user = await getSessionUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!(await hasPermission(user, "messages", "create"))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const text = String(body.text || "").trim();

  if (!text) {
    return NextResponse.json(
      { error: "الرسالة فارغة" },
      { status: 400 }
    );
  }

  if (text.length > 3_000_000) {
    return NextResponse.json(
      { error: "الرسالة طويلة جداً" },
      { status: 413 }
    );
  }

  const isManager = user.role === "manager";
  const targetId = body.investorId;
  const replyToId = body.replyToId || null;

  if (isManager && !targetId) {
    return NextResponse.json(
      { error: "لم يتم تحديد المستثمر" },
      { status: 400 }
    );
  }

  // إنشاء القيم مرة واحدة خارج mutateDb.
  // إعادة المحاولة لن تنشئ رسالة بمعرّف جديد.
  const now = new Date().toISOString();

  const expiresIn = Number(body.expiresIn) || 0;

  const expiresAt =
    Number.isFinite(expiresIn) && expiresIn > 0
      ? new Date(Date.now() + expiresIn * 1000).toISOString()
      : null;

  const messageId = `MSG-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;

  const result = await mutateDb((db) => {
    let investor: any = null;

    if (isManager) {
      investor = (db.investors || []).find(
        (i: any) => i.id === targetId
      );
    } else {
      investor = findInvestor(db, user);
    }

    if (!investor) {
      return {
        error: "المستثمر غير موجود",
        status: 404,
        message: null,
      };
    }

    const newMsg = {
      id: messageId,
      investorId: investor.id,
      senderRole: isManager ? "manager" : "investor",
      senderName: isManager ? "الدعم الفني" : investor.name,
      text,
      timestamp: now,
      readByManager: !isManager,
      readByInvestor: isManager,
      replyToId,
      reactions: {},
      expiresAt,
    };

    db.messages = [...(db.messages || []), newMsg];
    appendNotification(db, {
      sourceId: messageId,
      audience: isManager ? "investor" : "manager",
      ...(isManager ? { investorId: investor.id } : {}),
      category: "system", type: "message", event: "new-message",
      title: isManager ? "رسالة جديدة من الدعم" : "رسالة جديدة من مستثمر",
      description: text.slice(0, 500),
      href: isManager ? "/portal/messages" : "/app/messages", createdAt: now,
    });

    return {
      error: null,
      status: 200,
      message: newMsg,
    };
  }, mutationOptions);

  if (result.error || !result.message) {
    return NextResponse.json(
      { error: result.error || "تعذر إرسال الرسالة" },
      { status: result.status }
    );
  }

  return NextResponse.json({
    ok: true,
    message: result.message,
  });
}

// ═══════════════════════════════════════════
// PATCH - التفاعلات والتعديل وتعليم الرسائل كمقروءة
// ═══════════════════════════════════════════

export async function PATCH(req: Request) {
  const user = await getSessionUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!(await hasPermission(user, "messages", "update"))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const isManager = user.role === "manager";

  // ═══════════════════════════════════════
  // إضافة أو إزالة تفاعل
  // ═══════════════════════════════════════

  if (body.action === "react" && body.messageId && body.emoji) {
    const messageId = String(body.messageId);
    const emoji = String(body.emoji);

    const result = await mutateDb((db) => {
      const msg = (db.messages || []).find(
        (m: any) => m.id === messageId
      );

      if (!msg) {
        return {
          error: "الرسالة غير موجودة",
          status: 404,
          reactions: null,
        };
      }

      // الحفاظ على صلاحيات التفاعل الأصلية.
      if (isManager && msg.investorId) {
        // المدير يستطيع التفاعل مع رسائل المستثمرين.
      } else if (!isManager) {
        const investor = findInvestor(db, user);

        if (!investor || msg.investorId !== investor.id) {
          return {
            error: "Forbidden",
            status: 403,
            reactions: null,
          };
        }
      }

      msg.reactions = msg.reactions || {};

      const userKey = isManager ? "manager" : "investor";

      msg.reactions[emoji] = msg.reactions[emoji] || {};

      if (msg.reactions[emoji][userKey]) {
        delete msg.reactions[emoji][userKey];
      } else {
        msg.reactions[emoji][userKey] = true;
      }

      if (Object.keys(msg.reactions[emoji]).length === 0) {
        delete msg.reactions[emoji];
      }

      return {
        error: null,
        status: 200,
        reactions: msg.reactions,
      };
    }, mutationOptions);

    if (result.error || !result.reactions) {
      return NextResponse.json(
        { error: result.error || "تعذر تحديث التفاعل" },
        { status: result.status }
      );
    }

    return NextResponse.json({
      ok: true,
      reactions: result.reactions,
    });
  }

  // ═══════════════════════════════════════
  // تعديل نص الرسالة
  // ═══════════════════════════════════════

  if (
    body.action === "edit" &&
    body.messageId &&
    typeof body.text === "string"
  ) {
    const messageId = String(body.messageId);
    const newText = body.text.trim();

    if (!newText) {
      return NextResponse.json(
        { error: "النص فارغ" },
        { status: 400 }
      );
    }

    if (newText.length > 3_000_000) {
      return NextResponse.json(
        { error: "الرسالة طويلة جداً" },
        { status: 413 }
      );
    }

    // وقت ثابت لجميع محاولات إعادة الكتابة.
    const editedAt = new Date().toISOString();

    const result = await mutateDb((db) => {
      const msg = (db.messages || []).find(
        (m: any) => m.id === messageId
      );

      if (!msg) {
        return {
          error: "الرسالة غير موجودة",
          status: 404,
          message: null,
        };
      }

      // المرسل الأصلي فقط يستطيع تعديل الرسالة.
      let allowed = false;

      if (isManager) {
        allowed = msg.senderRole === "manager";
      } else {
        const investor = findInvestor(db, user);

        allowed =
          msg.senderRole === "investor" &&
          !!investor &&
          msg.investorId === investor.id;
      }

      if (!allowed) {
        return {
          error: "Forbidden",
          status: 403,
          message: null,
        };
      }

      msg.text = newText;
      msg.editedAt = editedAt;

      return {
        error: null,
        status: 200,
        message: msg,
      };
    }, mutationOptions);

    if (result.error || !result.message) {
      return NextResponse.json(
        { error: result.error || "تعذر تعديل الرسالة" },
        { status: result.status }
      );
    }

    return NextResponse.json({
      ok: true,
      message: result.message,
    });
  }

  // ═══════════════════════════════════════
  // تعليم الرسائل كمقروءة
  // ═══════════════════════════════════════

  const targetInvestorId = body.investorId;
  const readAt = new Date().toISOString();

  const result = await mutateDb((db) => {
    let marked = 0;
    const investor = isManager ? null : findInvestor(db, user);

    db.notificationReads = db.notificationReads || [];
    db.messages = (db.messages || []).map((m: any) => {
      if (isManager) {
        if (
          targetInvestorId &&
          m.investorId === targetInvestorId &&
          !m.readByManager
        ) {
          marked++;
          const messageId = String(m.id);
          const audience = "manager" as const;
          const id = notificationIdFor(messageId, audience, "new-message");
          const userKey = `manager:${String(user.email || "").toLowerCase()}`;
          if (!db.notificationReads.some((entry: any) => entry.id === id && entry.userKey === userKey)) db.notificationReads.push({ id, readAt, userKey });

          return {
            ...m,
            readByManager: true,
            readAt,
          };
        }
      } else if (
        investor &&
        m.investorId === investor.id &&
        !m.readByInvestor &&
        m.senderRole === "manager"
      ) {
        marked++;
        const messageId = String(m.id);
        const audience = "investor" as const;
        const id = notificationIdFor(messageId, audience, "new-message");
        const userKey = `investor:${String(user.email || "").toLowerCase()}`;
        if (!db.notificationReads.some((entry: any) => entry.id === id && entry.userKey === userKey)) db.notificationReads.push({ id, readAt, userKey });

        return {
          ...m,
          readByInvestor: true,
          readAt,
        };
      }

      return m;
    });

    return { marked };
  }, mutationOptions);

  return NextResponse.json({
    ok: true,
    marked: result.marked,
  });
}

// ═══════════════════════════════════════════
// DELETE - حذف رسالة
// ═══════════════════════════════════════════

export async function DELETE(req: Request) {
  const user = await getSessionUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const isManager = user.role === "manager";
  const canDeleteAny = isManager && await hasPermission(user, "messages", "delete");
  const canDeleteOwn = await hasPermission(user, "messages", "update");
  if (!canDeleteAny && !canDeleteOwn) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const messageId = body.messageId;

  if (!messageId) {
    return NextResponse.json(
      { error: "معرّف الرسالة مطلوب" },
      { status: 400 }
    );
  }

  const result = await mutateDb((db) => {
    const idx = (db.messages || []).findIndex(
      (m: any) => m.id === messageId
    );

    if (idx === -1) {
      return {
        error: "الرسالة غير موجودة",
        status: 404,
      };
    }

    const msg = db.messages[idx];

    // Manager-wide deletion requires the explicit delete permission.
    // Otherwise, deletion is limited to the sender's own message in their account.
    if (isManager) {
      if (!canDeleteAny && msg.senderRole !== "manager") return { error: "Forbidden", status: 403 };
    } else {
      const investor = findInvestor(db, user);
      if (!investor || !(msg.investorId === investor.id && msg.senderRole === "investor")) {
        return { error: "Forbidden", status: 403 };
      }
    }

    db.messages.splice(idx, 1);
    db.notifications = (db.notifications || []).filter((item: any) => item?.sourceId !== msg.id);
    db.notificationReads = (db.notificationReads || []).filter((entry: any) =>
      entry.id !== notificationIdFor(String(msg.id), "manager", "new-message") &&
      entry.id !== notificationIdFor(String(msg.id), "investor", "new-message")
    );

    return {
      error: null,
      status: 200,
    };
  }, mutationOptions);

  if (result.error) {
    return NextResponse.json(
      { error: result.error },
      { status: result.status }
    );
  }

  return NextResponse.json({ ok: true });
}
