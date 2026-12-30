export const dynamic = "force-dynamic";
export const revalidate = 0;
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { readDb, writeDb } from "@/lib/db";
import { getUserPermissions, hasPermission, investorDefaultPermissions, normalizePermissions, normalizeManagerPermissions, type PermissionAction, type PermissionModule } from "@/lib/permissions";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "manager" || !(await hasPermission(user, "team", "access"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const db = await readDb();
  const canManageInvestors = await hasPermission(user, "investors", "update");
  return NextResponse.json({ permissions: await getUserPermissions(user), managers: Object.entries(db.managerProfiles || {}).map(([email, p]: [string, any]) => ({ email, name: p?.name || email, permissions: normalizeManagerPermissions(p?.permissions), active: p?.active !== false })), investors: canManageInvestors ? (db.investors || []).map((i: any) => ({ id: i.id, email: i.email, name: i.name, permissions: i.permissions ? normalizePermissions(i.permissions) : investorDefaultPermissions(), customized: Boolean(i.permissions) })) : [] }, { headers: { "Cache-Control": "no-store" } });
}

export async function PUT(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "manager") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await req.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const targetType = body?.targetType === "investor" ? "investor" : "manager";
  if (!email || !body?.permissions) return NextResponse.json({ error: "بيانات غير مكتملة" }, { status: 400 });
  if (!(await hasPermission(user, targetType === "investor" ? "investors" : "team", "update"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const next = normalizePermissions(body.permissions);
  const own = await getUserPermissions(user);
  const isRoot = user.email === "manager@test.com" || user.email === "admmn@gmail.com";
  if (!isRoot) for (const module of Object.keys(next) as PermissionModule[]) for (const action of Object.keys(next[module]) as PermissionAction[]) if (next[module][action] && !own[module]?.[action]) return NextResponse.json({ error: "لا يمكنك منح صلاحية لا تملكها" }, { status: 403 });
  if (email === user.email && !isRoot) return NextResponse.json({ error: "لا يمكنك تعديل صلاحيات حسابك" }, { status: 403 });
  const db = await readDb();
  let entityId = email;
  if (targetType === "investor") {
    const investor = (db.investors || []).find((item: any) => String(item.email || "").toLowerCase() === email || item.id === body.id);
    if (!investor) return NextResponse.json({ error: "المستثمر غير موجود" }, { status: 404 });
    if (user.email !== "manager@test.com" && user.email !== "admmn@gmail.com") for (const module of Object.keys(next) as PermissionModule[]) for (const action of Object.keys(next[module]) as PermissionAction[]) if (next[module][action] && !own[module]?.[action]) return NextResponse.json({ error: "لا يمكنك منح صلاحية لا تملكها" }, { status: 403 });
    investor.permissions = next;
    investor.permissionsUpdatedAt = new Date().toISOString();
    investor.permissionsUpdatedBy = user.email;
    entityId = investor.id;
  } else {
    if (email === user.email && !isRoot) return NextResponse.json({ error: "لا يمكنك تعديل صلاحيات حسابك" }, { status: 403 });
    db.managerProfiles = db.managerProfiles || {};
    const previous = db.managerProfiles[email] || {};
    db.managerProfiles[email] = { ...previous, permissions: next, updatedAt: new Date().toISOString(), updatedBy: user.email, active: true };
  }
  db.auditLog = db.auditLog || [];
  db.auditLog.push({ id: `AUD-${Date.now()}`, timestamp: new Date().toISOString(), actor: user.email, actorRole: "manager", action: targetType === "investor" ? "تعديل صلاحيات مستثمر" : "تعديل صلاحيات مدير", entityId, entityName: email, details: "تم تحديث صلاحيات الوصول والعمليات" });
  await writeDb(db);
  return NextResponse.json({ ok: true, permissions: next }, { headers: { "Cache-Control": "no-store" } });
}
