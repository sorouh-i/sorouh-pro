export const dynamic = "force-dynamic";
export const revalidate = 0;

import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!(await hasPermission(user, "messages", "create"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { subject, message } = await req.json();
  if (!message?.trim()) return NextResponse.json({ error: "الرسالة مطلوبة" }, { status: 400 });

  const db = await readDb();
  const newMsg = {
    id: `MSG-${Date.now()}`,
    from: user.email,
    fromName: user.name || user.email,
    role: user.role,
    subject: subject || "رسالة من المستثمر",
    message: message.trim(),
    sentAt: new Date().toISOString(),
    read: false,
  };

  db.messages = [...(db.messages || []), newMsg];
  await writeDb(db);

  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "manager" || !(await hasPermission(user, "messages", "view"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const db = await readDb();
  const messages = (db.messages || []).sort((a: any, b: any) => (a.sentAt < b.sentAt ? 1 : -1));
  return NextResponse.json({ messages }, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "manager" || !(await hasPermission(user, "messages", "update"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await req.json();
  const db = await readDb();
  const msg = (db.messages || []).find((m: any) => m.id === id);
  
  if (msg) {
    msg.read = true;
    await writeDb(db);
  }

  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}