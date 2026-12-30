export const dynamic = "force-dynamic";
export const revalidate = 0;

import { NextResponse } from "next/server";
import { readDb } from "@/lib/db";
import { getSessionUser } from "@/lib/session";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ status: "unauthenticated" }, { status: 401 });

  // This endpoint is used by the investor portal to enforce investor
  // lifecycle state. A manager must never be redirected to the investor
  // suspended screen because of a coincident legacy investor record.
  if (user.role === "manager") {
    return NextResponse.json({ status: "active", role: user.role }, { headers: { "Cache-Control": "no-store" } });
  }

  const db = await readDb();

  const investor = (db.investors || []).find((i: any) => String(i.email || "").trim().toLowerCase() === user.email);
  if (investor) {
    if (investor.status === "suspended") {
      return NextResponse.json({
        status: "suspended",
        role: user.role,
        reason: investor.suspensionReason || "تم تعليق حسابك من قِبل المدير. يرجى التواصل معه لمزيد من التفاصيل.",
      });
    }
    return NextResponse.json({ status: "active", role: user.role });
  }

  const pending = (db.pendingSignups || []).find((p: any) => p.email === user.email);
  if (pending) return NextResponse.json({ status: "pending", role: user.role });

  return NextResponse.json({ status: "not_found", role: user.role });
}