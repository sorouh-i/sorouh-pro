export const dynamic = "force-dynamic";
export const revalidate = 0;

import { NextResponse } from "next/server";
import { readDb } from "@/lib/db";
import { getSessionUser } from "@/lib/session";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const db = await readDb();
  const history = (db.loginHistory || []).filter((h: any) => h.email === user.email).slice(0, 20);

  return NextResponse.json(
    { history },
    { headers: { "Cache-Control": "no-store" } }
  );
}