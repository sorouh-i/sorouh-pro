import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { readDbFresh } from "@/lib/db";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function tokenMatches(invite: any, token: string): boolean {
  const storedHash = String(invite?.inviteTokenHash || "");
  if (/^[a-f0-9]{64}$/i.test(storedHash)) {
    const submittedHash = createHash("sha256").update(token).digest();
    const expectedHash = Buffer.from(storedHash, "hex");
    if (expectedHash.length === submittedHash.length && timingSafeEqual(expectedHash, submittedHash)) return true;
  }
  return typeof invite?.inviteToken === "string" && invite.inviteToken === token;
}

/** Read-only preview: opening an invitation never consumes it. */
export async function GET(req: Request) {
  const token = new URL(req.url).searchParams.get("token")?.trim() || "";
  if (!token) return NextResponse.json({ error: "رابط الدعوة ناقص" }, { status: 400 });
  try {
    const db = await readDbFresh();
    const invite = (db.pendingSignups || []).find((item: any) => item.invited === true && tokenMatches(item, token));
    if (!invite) return NextResponse.json({ error: "رابط الدعوة غير صالح" }, { status: 404 });
    if (invite.revokedAt) return NextResponse.json({ error: "تم إلغاء هذه الدعوة" }, { status: 410 });
    if (invite.acceptedAt || Number(invite.uses || 0) >= 1) return NextResponse.json({ error: "تم استخدام هذه الدعوة مسبقاً" }, { status: 410 });
    const expiresAt = Date.parse(String(invite.expiresAt || ""));
    if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) return NextResponse.json({ error: "انتهت صلاحية الدعوة. اطلب دعوة جديدة من الإدارة." }, { status: 410 });
    return NextResponse.json({
      ok: true,
      invite: {
        name: String(invite.name || ""),
        email: String(invite.email || ""),
        accountType: invite.accountType === "manager" ? "manager" : "investor",
        expiresAt: invite.expiresAt,
      },
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[invite/accept] Preview failed:", error);
    return NextResponse.json({ error: "تعذر التحقق من الدعوة حالياً. حاول مرة أخرى." }, { status: 503 });
  }
}

/** Legacy POST is retained but cannot consume an invite or issue a session. */
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const token = typeof body?.token === "string" ? body.token.trim() : "";
  if (!token) return NextResponse.json({ error: "رابط الدعوة ناقص" }, { status: 400 });
  return NextResponse.json({
    ok: false,
    error: "أكمل إنشاء حسابك أولاً باستخدام بريد الدعوة وكلمة المرور.",
    redirect: `/signup?token=${encodeURIComponent(token)}`,
  }, { status: 409, headers: { "Cache-Control": "no-store" } });
}
