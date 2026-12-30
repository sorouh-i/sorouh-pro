export const dynamic = "force-dynamic";
export const revalidate = 0;

import { NextResponse } from "next/server";
import { randomUUID, createHash, randomBytes } from "node:crypto";
import { reservePublicUserId } from "@/lib/public-user-id";
import { readDbFresh, writeDb } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";

const EXPIRY_OPTIONS: Record<string, number | null> = {
  "1h": 60 * 60 * 1000, "1d": 24 * 60 * 60 * 1000,
  "3d": 3 * 24 * 60 * 60 * 1000, "7d": 7 * 24 * 60 * 60 * 1000,
  "30d": 30 * 24 * 60 * 60 * 1000, "never": null,
};

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "manager" || !(await hasPermission(user, "investors", "create"))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const duration = typeof body?.duration === "string" && Object.prototype.hasOwnProperty.call(EXPIRY_OPTIONS, body.duration) ? body.duration : "7d";
  const db = await readDbFresh();
  const investor = (db.investors || []).find((item: any) => item.id === id);
  if (!investor) return NextResponse.json({ error: "المستثمر غير موجود" }, { status: 404 });
  if (investor.archived || investor.status !== "active") {
    return NextResponse.json({ error: "لا يمكن إصدار رابط دخول لحساب غير نشط" }, { status: 409 });
  }
  if (investor.accessStatus === "active" || investor.passwordHash || investor.accessActivated === true) {
    return NextResponse.json({ error: "تم تفعيل دخول هذا المستثمر بالفعل" }, { status: 409 });
  }

  // Reserve one stable private account identifier for this investor; it survives link reissues.
  if (!/^\d{10}$/.test(String(investor.publicUserId || ""))) {
    investor.publicUserId = reservePublicUserId(db);
  }

  // Reissuing a link invalidates every earlier unused link for this investor.
  db.investorAccessInvites = db.investorAccessInvites || [];
  const now = new Date();
  const nowIso = now.toISOString();
  for (const old of db.investorAccessInvites) {
    if (old.investorId === id && !old.usedAt && !old.revokedAt) old.revokedAt = nowIso;
  }

  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const inviteId = `INV-ACCESS-${randomUUID()}`;
  const ttl = EXPIRY_OPTIONS[duration];
  const expiresAt = ttl === null ? null : new Date(now.getTime() + ttl).toISOString();
  db.investorAccessInvites.push({
    id: inviteId,
    investorId: id,
    publicUserId: investor.publicUserId,
    duration,
    email: String(investor.email).trim().toLowerCase(),
    tokenHash,
    createdAt: nowIso,
    expiresAt,
    createdBy: user.email,
    usedAt: null,
    revokedAt: null,
    uses: 0,
    maxUses: 1,
  });
  db.auditLog = db.auditLog || [];
  db.auditLog.push({
    id: `AUD-${randomUUID()}`, timestamp: nowIso, actor: user.email, actorRole: "manager",
    action: "إصدار رابط تفعيل دخول مستثمر", entityId: investor.id, entityName: investor.name,
    details: `تم إصدار رابط تفعيل دخول بمدة ${duration === "never" ? "بدون انتهاء" : duration}. الحساب الاستثماري والمحفظة موجودان مسبقاً.`,
  });

  try { await writeDb(db); }
  catch (error) {
    console.error("[investor-access-invite] write failed:", error);
    return NextResponse.json({ error: "تعذر حفظ رابط الدخول. حدّث الصفحة وحاول مجدداً" }, { status: 409 });
  }

  return NextResponse.json({
    ok: true,
    inviteId,
    expiresAt,
    duration,
    publicUserId: investor.publicUserId,
    inviteUrl: `/signup?accessToken=${token}&user=${encodeURIComponent(investor.publicUserId)}&email=${encodeURIComponent(String(investor.email || "").trim().toLowerCase())}`,
  }, { headers: { "Cache-Control": "no-store" } });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "manager" || !(await hasPermission(user, "investors", "create"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const db = await readDbFresh();
  const invite = (db.investorAccessInvites || []).find((x: any) => x.investorId === id && (!body.inviteId || x.id === body.inviteId) && !x.usedAt && !x.revokedAt);
  if (!invite) return NextResponse.json({ error: "لا يوجد رابط نشط قابل للإلغاء" }, { status: 404 });
  const now = new Date().toISOString();
  const nowIso = new Date().toISOString();
  invite.revokedAt = nowIso;
  invite.revokedBy = user.email;
  db.auditLog = db.auditLog || [];
  db.auditLog.push({ id: `AUD-${randomUUID()}`, timestamp: nowIso, actor: user.email, actorRole: "manager", action: "إلغاء رابط دخول مستثمر", entityId: id, entityName: invite.email, details: "تم إبطال الرابط فوراً من الخادم" });
  try { await writeDb(db); } catch { return NextResponse.json({ error: "تعذر حفظ إلغاء الرابط" }, { status: 409 }); }
  return NextResponse.json({ ok: true });
}
