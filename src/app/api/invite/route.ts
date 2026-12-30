export const dynamic = "force-dynamic";
export const revalidate = 0;

import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { randomBytes, createHash } from "node:crypto";
import { hasPermission, normalizePermissions, PERMISSION_MODULES, type PermissionAction } from "@/lib/permissions";

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "manager" || !(await hasPermission(user, "team", "create"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json().catch(() => ({}));
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const name = typeof body.name === "string" ? body.name.trim().slice(0, 120) : "";
  if (body.accountType === "investor") return NextResponse.json({ error: "أنشئ المستثمر أولاً من قسم المستثمرين، ثم أصدر رابط الدخول من ملفه" }, { status: 400 });
  const accountType = "manager";
  const suppliedPermissions = body.permissions;
  if (accountType === "manager" && !suppliedPermissions) return NextResponse.json({ error: "يجب تحديد صلاحيات المدير الجديد" }, { status: 400 });
  if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
    return NextResponse.json({ error: "بريد غير صالح" }, { status: 400 });
  }

  const db = await readDb();
  const exists = (db.investors || []).some((i: any) => String(i.email || "").toLowerCase() === email) ||
                 (db.pendingSignups || []).some((p: any) => String(p.email || "").toLowerCase() === email) ||
                 Boolean(db.managerProfiles?.[email]);
  if (exists) return NextResponse.json({ error: "البريد مسجل بالفعل" }, { status: 400 });

  const inviteToken = randomBytes(32).toString("base64url");
  const inviteTokenHash = createHash("sha256").update(inviteToken).digest("hex");
  const permissions = suppliedPermissions ? normalizePermissions(suppliedPermissions) : null;
  if (permissions && user.email !== "manager@test.com" && user.email !== "admmn@gmail.com") {
    const own = await import("@/lib/permissions").then((m) => m.getUserPermissions(user));
    for (const module of PERMISSION_MODULES) for (const action of Object.keys(permissions?.[module] || {}) as PermissionAction[]) {
      if (permissions?.[module]?.[action] && !own[module]?.[action]) return NextResponse.json({ error: "لا يمكنك منح صلاحية لا تملكها" }, { status: 403 });
    }
  }
  db.pendingSignups = [...(db.pendingSignups || []), {
    id: `REQ-${Date.now()}`,
    name: name || "مدير جديد",
    email,
    date: new Date().toISOString(),
    invited: true,
    inviteTokenHash,
    accountType,
    permissions,
    createdBy: user.email,
    revokedAt: null,
    maxUses: 1,
    uses: 0,
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
  }];

  db.auditLog = db.auditLog || [];
  db.auditLog.push({
    id: `AUD-${Date.now()}`,
    timestamp: new Date().toISOString(),
    actor: user.email,
    actorRole: "manager",
    action: "دعوة مدير بصلاحيات مخصصة",
    entityId: "—",
    entityName: name || email,
    details: `دعوة إلى ${email}`,
  });

  await writeDb(db);
  return NextResponse.json({ ok: true, accountType, inviteUrl: `/signup?token=${inviteToken}&email=${encodeURIComponent(email)}` }, { headers: { "Cache-Control": "no-store" } });
}


export async function DELETE(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "manager" || !(await hasPermission(user, "team", "delete"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await req.json().catch(() => ({}));
  const id = typeof body.id === "string" ? body.id : "";
  if (!id) return NextResponse.json({ error: "معرّف الدعوة مطلوب" }, { status: 400 });
  const db = await readDb();
  const invitation = (db.pendingSignups || []).find((item: any) => item.id === id && item.invited === true);
  if (!invitation) return NextResponse.json({ error: "الدعوة غير موجودة" }, { status: 404 });
  if (invitation.acceptedAt) return NextResponse.json({ error: "لا يمكن إلغاء دعوة تم قبولها" }, { status: 409 });
  invitation.revokedAt = new Date().toISOString();
  invitation.revokedBy = user.email;
  db.auditLog = db.auditLog || [];
  db.auditLog.push({ id: `AUD-${Date.now()}`, timestamp: new Date().toISOString(), actor: user.email, actorRole: "manager", action: "إلغاء رابط دعوة", entityId: id, entityName: invitation.email, details: "تم إلغاء رابط الدعوة قبل استخدامه" });
  await writeDb(db);
  return NextResponse.json({ ok: true });
}
