export const dynamic = "force-dynamic";
export const revalidate = 0;

import { NextResponse } from "next/server";
import { readDb } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "manager" || !(await hasPermission(user, "reports", "export"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const db = await readDb();
  const investors = db.investors || [];
  const profits = db.profits || [];
  const requests = db.requests || [];

  const totals = {
    investors: investors.length,
    funds: investors.reduce((s: number, i: any) => s + (i.balance || 0), 0),
    profits: profits.reduce((s: number, p: any) => s + (p.amount || 0), 0),
    pendingRequests: requests.filter((r: any) => r.status === "pending").length,
  };

  const perInvestor = investors.map((i: any) => {
    const invProfits = profits.filter((p: any) => p.investorId === i.id);
    return {
      id: i.id,
      name: i.name,
      email: i.email,
      status: i.status,
      balance: i.balance || 0,
      totalProfits: i.totalProfits || 0,
      profitEntries: invProfits.length,
      lastActivity: i.lastActivity || "—",
    };
  });

  return NextResponse.json({ totals, perInvestor }, { headers: { "Cache-Control": "no-store" } });
}
