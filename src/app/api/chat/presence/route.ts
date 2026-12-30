
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";
import { mutateDb } from "@/lib/db";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const mutationOptions = {
  attempts: 8,
  baseDelayMs: 60,
};

export async function POST(req: Request) {
  try {
    // التحقق من جلسة المستخدم
    const user = await getSessionUser();

    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    // الحفاظ على صلاحية الوصول إلى الرسائل
    if (!(await hasPermission(user, "messages", "access"))) {
      return NextResponse.json(
        { error: "Forbidden" },
        { status: 403 }
      );
    }

    // قراءة بيانات الطلب
    const body = await req.json().catch(() => ({}));

    const action = body.action || "heartbeat";
    const email = (user.email || "").toLowerCase().trim();

    if (!email) {
      return NextResponse.json(
        { error: "User email is missing" },
        { status: 400 }
      );
    }

    // تحديث الحضور على أحدث نسخة من قاعدة البيانات.
    // mutateDb تعيد المحاولة تلقائياً عند تعارض الكتابة.
    await mutateDb((db) => {
      const now = new Date().toISOString();

      db.presence = db.presence || {};

      db.presence[email] = db.presence[email] || {};

      if (action === "typing") {
        // تحديث مؤشر الكتابة وآخر نبضة اتصال
        db.presence[email].typingAt = now;
        db.presence[email].lastHeartbeat = now;
      } else {
        // تحديث الاتصال وآخر ظهور
        db.presence[email].lastHeartbeat = now;
        db.presence[email].lastSeen = now;
      }
    }, mutationOptions);

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[CHAT_PRESENCE_POST]", error);

    return NextResponse.json(
      { error: "تعذر تحديث حالة الاتصال، حاول مرة أخرى" },
      { status: 503 }
    );
  }
}
