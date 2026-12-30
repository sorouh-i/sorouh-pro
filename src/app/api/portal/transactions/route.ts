export const dynamic = "force-dynamic";
export const revalidate = 0;

import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { readDbStrict } from "@/lib/db";
import { resolveInvestorForSession } from "@/lib/session-scope";
import { paymentPresentation } from "@/lib/payment-presentation";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "investor") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  let db;
  try { db = await readDbStrict({ fresh: true }); }
  catch (error) {
    console.error("[portal/transactions] Database read failed", error);
    return NextResponse.json({ error: "تعذر تحميل الحركات المالية" }, { status: 503 });
  }

  const investor = user.investorId
    ? (db.investors || []).find((item: any) => item.id === user.investorId)
    : resolveInvestorForSession(db.investors || [], { email: user.email, supabaseId: user.supabaseId });
  if (!investor) return NextResponse.json({ error: "لم يتم العثور على سجل المستثمر المرتبط بالجلسة" }, { status: 404 });

  const requests = (db.requests || []).filter((item: any) => item.investorId === investor.id);
  const requestsById = new Map(requests.map((item: any) => [String(item.id), item]));
  const ledger = (db.financialTransactions || []).filter((item: any) => item.investorId === investor.id);
  const ledgerSourceIds = new Set(ledger.map((item: any) => String(item.sourceId || "")));
  const profits = (db.profits || []).filter((item: any) => item.investorId === investor.id && !ledgerSourceIds.has(String(item.id))).map((item: any) => ({
    id: item.id, date: item.date, type: "profit", amount: Number(item.amount) || 0, note: item.note || "", status: "confirmed", ref: item.id,
    originalAmount: Number(item.amount) || 0, originalCurrency: "SAR", currency: "SAR",
  }));
  const ledgerRows = ledger.map((entry: any) => {
    const request: any = requestsById.get(String(entry.sourceId || ""));
    const payment = paymentPresentation(db, request?.details || {}, investor);
    return {
      id: entry.id, date: entry.createdAt, type: entry.type === "opening_capital" ? "capital_adjustment" : entry.type,
      amount: (Number(entry.amount) || 0) * (entry.type === "capital_adjustment" && entry.direction === "debit" ? -1 : 1),
      note: entry.description || "", status: entry.status || "posted", ref: entry.sourceId || entry.id,
      balanceBefore: entry.balanceBefore, balanceAfter: entry.balanceAfter, direction: entry.direction,
      currency: entry.currency || "SAR", ...payment,
      originalAmount: Number(request?.details?.originalAmount) || Number(entry.amount) || 0,
    };
  });
  const pendingRows = requests.filter((request: any) =>
    (request.type === "deposit" || request.type === "withdraw") &&
    !(request.status === "executed" && ledgerSourceIds.has(String(request.id)))
  ).map((request: any) => ({
    id: request.id, date: request.createdAt, type: request.type, amount: Number(request.amount) || 0,
    note: request.note || "", status: request.status, ref: request.id,
    currency: request.details?.currency || "SAR", ...paymentPresentation(db, request.details || {}, investor),
    originalAmount: Number(request.details?.originalAmount) || Number(request.amount) || 0,
  }));
  const transactions = [...profits, ...ledgerRows, ...pendingRows].sort((a: any, b: any) => Date.parse(b.date || "") - Date.parse(a.date || ""));
  return NextResponse.json({ transactions }, { headers: { "Cache-Control": "no-store, max-age=0" } });
}
