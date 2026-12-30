
export const dynamic = "force-dynamic";
export const revalidate = 0;

import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";
import { readDbStrict } from "@/lib/db";

type AnyRecord = Record<string, any>;

function asArray(value: any): AnyRecord[] {
  return Array.isArray(value)
    ? value.filter((item) => item && typeof item === "object")
    : [];
}

function isAvailable(item: AnyRecord) {
  const status = String(item.status || "").toLowerCase();
  return !["deleted", "archived", "removed"].includes(status);
}

function getLast4(item: AnyRecord, fields: string[]): string {
  if (item.last4 || item.lastFour) {
    return String(item.last4 || item.lastFour).slice(-4);
  }

  for (const field of fields) {
    const value = String(item[field] || "").replace(/\s/g, "");
    if (value) return value.slice(-4);
  }

  return "";
}

function normalizeCard(item: AnyRecord, index: number) {
  const last4 = getLast4(item, [
    "cardNumber",
    "number",
    "accountNumber",
  ]);

  return {
    id: item.id || `card-${index}`,
    label:
      item.label ||
      item.name ||
      item.cardName ||
      item.bank ||
      "بطاقة",
    last4,
  };
}

function normalizeAccount(item: AnyRecord, index: number) {
  const last4 = getLast4(item, [
    "iban",
    "accountNumber",
    "account",
    "number",
  ]);

  const existingMask = item.masked || item.maskedIban;

  return {
    id: item.id || `account-${index}`,
    bank:
      item.bank ||
      item.bankName ||
      item.name ||
      "حساب بنكي",
    masked:
      existingMask
        ? String(existingMask)
        : last4
          ? `**** ${last4}`
          : "****",
  };
}

function uniqueById(items: AnyRecord[]) {
  const seen = new Set<string>();

  return items.filter((item) => {
    const key = String(item.id);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export async function GET() {
  const user = await getSessionUser();

  if (!user || user.role !== "investor") {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  if (!(await hasPermission(user, "dashboard", "view"))) {
    return NextResponse.json(
      { error: "Forbidden" },
      { status: 403 }
    );
  }

  let db: AnyRecord;

  try {
    db = await readDbStrict();
  } catch (error) {
    console.error("[portal/data] Database read failed:", error);

    return NextResponse.json(
      { error: "تعذر الاتصال بقاعدة البيانات" },
      {
        status: 503,
        headers: { "Cache-Control": "no-store" },
      }
    );
  }

  const investor = (db.investors || []).find(
    (i: AnyRecord) => i.id === user.investorId
  );

  if (!investor) {
    return NextResponse.json(
      { error: "Not found" },
      { status: 404 }
    );
  }

  if (investor.status === "suspended") {
    return NextResponse.json(
      {
        error: "suspended",
        reason:
          investor.suspensionReason ||
          "تم تعليق حسابك من قِبل المدير.",
      },
      {
        status: 403,
        headers: { "Cache-Control": "no-store" },
      }
    );
  }

  const investorId = investor.id;

  const profits = (db.profits || []).filter(
    (p: AnyRecord) => p.investorId === investorId
  );

  const requests = (db.requests || [])
    .filter((r: AnyRecord) => r.investorId === investorId)
    .sort((a: AnyRecord, b: AnyRecord) => {
      const ta = new Date(a.createdAt || 0).getTime();
      const tb = new Date(b.createdAt || 0).getTime();
      return tb - ta;
    });

  /*
   * الحسابات والبطاقات المرتبطة بالمستثمر.
   * تُقرأ من بيانات المستثمر أو من مجموعات قاعدة البيانات
   * بشرط تطابق investorId لمنع اختلاط بيانات المستثمرين.
   */

  const investorCards = [
    ...asArray(investor.cards),
    ...asArray(investor.linkedCards),
  ];

  const databaseCards = [
    ...asArray(db.cards),
    ...asArray(db.investorCards),
  ].filter((item) => item.investorId === investorId);

  const investorAccounts = [
    ...asArray(investor.accounts),
    ...asArray(investor.bankAccounts),
    ...asArray(investor.linkedAccounts),
  ];

  const databaseAccounts = [
    ...asArray(db.accounts),
    ...asArray(db.bankAccounts),
    ...asArray(db.investorBankAccounts),
  ].filter((item) => item.investorId === investorId);

  const cards = uniqueById(
    [...investorCards, ...databaseCards]
      .filter(isAvailable)
      .map(normalizeCard)
  );

  const accounts = uniqueById(
    [...investorAccounts, ...databaseAccounts]
      .filter(isAvailable)
      .map(normalizeAccount)
  );

  const safeInvestor = { ...investor };

  if (
    String(safeInvestor.email || "").endsWith("@placeholder.local")
  ) {
    safeInvestor.email = "";
  }

  delete safeInvestor.passwordHash;
  delete safeInvestor.supabaseUserId;

  // ضمان وجود عملة صالحة دائماً
  if (
    typeof safeInvestor.currency !== "string" ||
    !safeInvestor.currency.trim()
  ) {
    safeInvestor.currency = "SAR";
  } else {
    safeInvestor.currency =
      safeInvestor.currency.trim().toUpperCase();
  }

  return NextResponse.json(
    {
      investor: safeInvestor,
      profits,
      requests,
      cards,
      accounts,
    },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
        Pragma: "no-cache",
      },
    }
  );
}
