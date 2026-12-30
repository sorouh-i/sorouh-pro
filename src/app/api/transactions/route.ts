export const dynamic = "force-dynamic";
export const revalidate = 0;

import { NextResponse } from "next/server";
import { readDbStrict } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";
import { paymentPresentation } from "@/lib/payment-presentation";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (user.role !== "manager" || !(await hasPermission(user, "transactions", "view"))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let db;
  try {
    db = await readDbStrict();
  } catch (error) {
    console.error("[transactions][GET] Database read failed:", error);
    return NextResponse.json({ error: "تعذر تحميل الحركات المالية" }, { status: 503 });
  }

  const investors = db.investors || [];
  const requestsById = new Map((db.requests || []).map((request: any) => [String(request.id), request]));
  const ledgerSourceIds = new Set(
    (db.financialTransactions || []).map((entry: any) => String(entry.sourceId || ""))
  );
  const profits = (db.profits || [])
    .filter((profit: any) => !ledgerSourceIds.has(String(profit.id)))
    .map((profit: any) => ({
      id: profit.id,
      date: profit.date,
      type: "profit",
      investorId: profit.investorId,
      investorName: investors.find((item: any) => item.id === profit.investorId)?.name || "—",
      amount: Number(profit.amount) || 0,
      note: profit.note || "",
      status: "confirmed",
      ref: profit.id,
      originalAmount: Number(profit.amount) || 0,
      originalCurrency: "SAR",
    }));

  const ledger = (db.financialTransactions || []).map((entry: any) => {
    const request: any = requestsById.get(String(entry.sourceId || ""));
    const details = request?.details || {};
    return ({
    id: entry.id,
    date: entry.createdAt,
    type: entry.type === "opening_capital" ? "capital_adjustment" : entry.type,
    investorId: entry.investorId,
    investorName: investors.find((item: any) => item.id === entry.investorId)?.name || "—",
    amount: (Number(entry.amount) || 0) * (entry.type === "capital_adjustment" && entry.direction === "debit" ? -1 : 1),
    note: entry.description || "",
    status: entry.status || "posted",
    ref: entry.sourceId || entry.id,
    balanceBefore: entry.balanceBefore,
    balanceAfter: entry.balanceAfter,
    direction: entry.direction,
    currency: entry.currency || "SAR",
    source: entry.source,
    ...paymentPresentation(db, details),
    originalAmount: Number(details.originalAmount) || Number(entry.amount) || 0,
    originalCurrency: String(details.currency || entry.currency || "SAR"),
  });
  });

  const unpostedOrHistoricalRequests = (db.requests || [])
    .filter((request: any) =>
      (request.type === "withdraw" || request.type === "deposit") &&
      !(request.status === "executed" && ledgerSourceIds.has(String(request.id)))
    )
    .map((request: any) => ({
      id: request.id,
      date: request.createdAt,
      type: request.type,
      investorId: request.investorId,
      investorName: request.investorName || investors.find((item: any) => item.id === request.investorId)?.name || "—",
      amount: Number(request.amount) || 0,
      note: request.note || "",
      status: request.status,
      ref: request.id,
      ...paymentPresentation(db, request.details || {}),
      originalAmount: Number(request.details?.originalAmount) || Number(request.amount) || 0,
      originalCurrency: String(request.details?.currency || "SAR"),
    }));

  const transactions = [...profits, ...ledger, ...unpostedOrHistoricalRequests].sort(
    (a: any, b: any) => Date.parse(b.date || "") - Date.parse(a.date || "")
  );

  return NextResponse.json(
    { transactions },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}
