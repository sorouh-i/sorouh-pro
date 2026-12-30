export const dynamic = "force-dynamic";
export const revalidate = 0;

import { NextResponse } from "next/server";
import { readDb, writeDb, mutateDb } from "@/lib/db";
import { appendNotification } from "@/lib/notifications";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";

async function getContext() {
  const user = await getSessionUser();
  if (!user) return { error: "Unauthorized", status: 401 } as const;
  const db = await readDb();
  if (user.role === "manager") {
    db.managerProfiles = db.managerProfiles || {};
    const key = String(user.email || "").toLowerCase();
    if (!key) return { error: "تعذر تحديد حساب المدير", status: 400 } as const;
    // The login flow maintains a manager's authenticated profile record in
    // investors for legacy compatibility; reuse it so 2FA state stays unified.
    const authenticatedRecord = (db.investors || []).find(
      (i: any) => (i.email || "").toLowerCase() === key
    );
    const record = authenticatedRecord || db.managerProfiles[key] || {
      id: `MANAGER-${key}`, name: key.split("@")[0], email: key,
      phone: "", bio: "", jobTitle: "مدير النظام", twoFAEnabled: false,
    };
    if (!authenticatedRecord && !db.managerProfiles[key]) {
      db.managerProfiles[key] = record;
      await writeDb(db);
    }
    return { user, db, record, manager: true, key } as const;
  }
  const record = (db.investors || []).find(
    (i: any) => i.id === user.investorId
  );
  if (!record) return { error: "لم يتم العثور على سجل مستثمر معتمد لهذا الحساب", status: 404 } as const;
  return { user, db, record, manager: false, key: "" } as const;
}

export async function GET() {
  const ctx = await getContext();
  if ("error" in ctx) return NextResponse.json({ error: ctx.error }, { status: ctx.status });
  if (!(await hasPermission(ctx.user, "settings", "view"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { record } = ctx;
  const target = record;
  return NextResponse.json({
    investor: {
      id: record.id, accountId: record.publicUserId || record.id || "", name: record.name, email: String(record.email || "").endsWith("@placeholder.local") ? "" : record.email,
      publicUserId: record.publicUserId || "", phone: record.phone || "", bio: record.bio || "", jobTitle: record.jobTitle || "",
      twoFAEnabled: record.twoFAEnabled === true, hideOnline: record.hideOnline === true, avatar: record.avatar || null, coverImage: record.coverImage || null,
    },
  }, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(req: Request) {
  const ctx = await getContext();
  if ("error" in ctx) return NextResponse.json({ error: ctx.error }, { status: ctx.status });
  if (!(await hasPermission(ctx.user, "settings", "update"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "بيانات الملف الشخصي غير صالحة" }, { status: 400 });
  }

  const allowed = ["name", "phone", "bio", "jobTitle"];
  const limits: Record<string, number> = { name: 100, phone: 32, bio: 500, jobTitle: 100 };
  const updates: Record<string, unknown> = {};
  for (const key of allowed) {
    if (body[key] !== undefined && typeof body[key] !== "string") {
      return NextResponse.json({ error: `قيمة الحقل ${key} غير صالحة` }, { status: 400 });
    }
    if (typeof body[key] === "string") updates[key] = body[key].trim();
  }
  if (body.hideOnline !== undefined && typeof body.hideOnline !== "boolean") {
    return NextResponse.json({ error: "قيمة إعداد الخصوصية غير صالحة" }, { status: 400 });
  }
  if (body.hideOnline !== undefined) (updates as Record<string, unknown>).hideOnline = body.hideOnline;
  if (!Object.keys(updates).length) return NextResponse.json({ error: "لا توجد حقول للتحديث" }, { status: 400 });

  for (const [key, value] of Object.entries(updates)) {
    if (typeof value !== "string") continue;
    if (value.length > limits[key] || /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(value)) {
      return NextResponse.json({ error: `قيمة الحقل ${key} غير صالحة أو تتجاوز الحد المسموح` }, { status: 400 });
    }
  }
  if (updates.name !== undefined && updates.name === "") return NextResponse.json({ error: "الاسم الكامل مطلوب" }, { status: 400 });
  if (typeof updates.phone === "string" && updates.phone && !/^[+0-9()\-\s]{6,32}$/.test(updates.phone)) return NextResponse.json({ error: "رقم الهاتف غير صالح" }, { status: 400 });

  const now = new Date().toISOString();
  const saved = await mutateDb((fresh) => {
    let target: any;
    if (ctx.manager) {
      const email = String(ctx.user.email || "").toLowerCase();
      target = (fresh.investors || []).find((item: any) => String(item.email || "").toLowerCase() === email)
        || (fresh.managerProfiles || {})[ctx.key];
    } else {
      target = (fresh.investors || []).find((item: any) => item.id === ctx.user.investorId);
    }
    if (!target) return null;
    Object.assign(target, updates);
    if (!ctx.manager) target.lastActivity = "الآن";
    if (["name", "phone", "bio", "jobTitle"].some((key) => Object.prototype.hasOwnProperty.call(updates, key)) && !ctx.manager) {
      appendNotification(fresh, { sourceId: `profile-${target.id}-${now}`, audience: "manager", category: "system", type: "account", event: "profile-updated", title: "تم تحديث بيانات مستثمر", description: target.name || target.email, href: "/app/investors", createdAt: now });
    }
    if (Object.keys(updates).some((key) => key !== "hideOnline")) {
      fresh.auditLog = fresh.auditLog || [];
      fresh.auditLog.push({
        id: `AUD-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        timestamp: now, actor: target.name || target.email,
        actorRole: ctx.user.role, action: "تحديث الملف الشخصي", entityId: target.id,
        entityName: target.name, details: Object.keys(updates).filter((key) => key !== "hideOnline").join(", "),
      });
    }
    return target;
  }, { attempts: 8, baseDelayMs: 60 });
  if (!saved) return NextResponse.json({ error: "لم يتم العثور على الحساب" }, { status: 404 });
  const target = saved;

  return NextResponse.json({ ok: true, investor: {
    id: saved.id, accountId: saved.publicUserId || saved.id || "", name: saved.name,
    email: String(saved.email || "").endsWith("@placeholder.local") ? "" : saved.email,
    publicUserId: saved.publicUserId || "", phone: saved.phone || "", bio: saved.bio || "",
    jobTitle: saved.jobTitle || "", twoFAEnabled: saved.twoFAEnabled === true,
    hideOnline: target.hideOnline === true, avatar: saved.avatar || null, coverImage: saved.coverImage || null,
  } }, { headers: { "Cache-Control": "no-store" } });
}

export async function DELETE() {
  const ctx = await getContext();
  if ("error" in ctx) return NextResponse.json({ error: ctx.error }, { status: ctx.status });
  return NextResponse.json(
    { error: "حذف الحساب نهائياً معطل لحماية السجلات المالية. تواصل مع الإدارة لطلب أرشفة الحساب." },
    { status: 409, headers: { "Cache-Control": "no-store" } }
  );
}
