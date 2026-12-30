import { randomUUID } from "node:crypto";
import type { DbShape } from "@/lib/db";

export type FinancialTransactionInput = {
  investorId: string;
  type: "deposit" | "withdraw" | "profit" | "capital_adjustment" | "opening_capital";
  direction?: "credit" | "debit";
  amount: number;
  currency?: string;
  balanceBefore: number;
  balanceAfter: number;
  source: string;
  sourceId: string;
  actorEmail: string;
  description?: string;
};

/**
 * Append a request-linked financial movement to the application ledger.
 * The idempotency key is stable for the source request and movement type.
 * This is application-level protection within app_state/main, not a substitute
 * for a database table with a UNIQUE constraint and SQL transaction.
 */
export function appendFinancialTransaction(
  db: DbShape,
  input: FinancialTransactionInput
): void {
  const amountMinor = Math.round(input.amount * 100);
  const beforeMinor = Math.round(input.balanceBefore * 100);
  const afterMinor = Math.round(input.balanceAfter * 100);
  if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0 ||
      !Number.isSafeInteger(beforeMinor) || beforeMinor < 0 ||
      !Number.isSafeInteger(afterMinor) || afterMinor < 0) {
    throw new Error("Invalid monetary precision for financial ledger entry");
  }
  const direction = input.direction || (input.type === "withdraw" ? "debit" : "credit");
  if (afterMinor !== (direction === "credit" ? beforeMinor + amountMinor : beforeMinor - amountMinor)) {
    throw new Error("Ledger balance transition does not match the transaction amount");
  }

  const idempotencyKey = `${input.source}:${input.sourceId}:${input.type}`;
  db.financialTransactions = db.financialTransactions || [];
  if (db.financialTransactions.some((item: any) => item.idempotencyKey === idempotencyKey)) {
    throw new Error("Financial transaction already recorded for this source");
  }

  db.financialTransactions.push({
    id: `FT-${randomUUID()}`,
    investorId: input.investorId,
    type: input.type,
    direction,
    amount: amountMinor / 100,
    currency: input.currency || "SAR",
    balanceBefore: beforeMinor / 100,
    balanceAfter: afterMinor / 100,
    source: input.source,
    sourceId: input.sourceId,
    idempotencyKey,
    actorEmail: input.actorEmail,
    description: input.description || "",
    status: "posted",
    createdAt: new Date().toISOString(),
  });
}
