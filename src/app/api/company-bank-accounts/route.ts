
export const dynamic = "force-dynamic";
export const revalidate = 0;

import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { readDbStrict, writeDb } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";
import { validateIban } from "@/lib/iban";

const ALLOWED_CURRENCIES = [
  "SAR",
  "AED",
  "KWD",
  "QAR",
  "BHD",
  "OMR",
];

function jsonError(message: string, status: number) {
  return NextResponse.json(
    { error: message },
    {
      status,
      headers: { "Cache-Control": "no-store, max-age=0" },
    }
  );
}

async function getUser() {
  return getSessionUser();
}

function findDirectoryBank(db: any, bankDirectoryId: string) {
  return (db.bankDirectory || []).find((bank: any) => bank.id === bankDirectoryId && bank.isActive !== false) || null;
}

function normalizeDefault(accounts: any[], preferredId?: string) {
  const active = accounts.filter((item) => item && item.isActive !== false);
  const selected =
    active.find((item) => item.id === preferredId) ||
    active.find((item) => item.isDefault === true) ||
    active[0];
  for (const item of accounts) item.isDefault = !!selected && item.id === selected.id;
}

/**
 * GET — عرض الحسابات البنكية النشطة.
 */
export async function GET() {
  const user = await getUser();

  if (!user) {
    return jsonError("Unauthorized", 401);
  }
  if (user.role === "manager" && !(await hasPermission(user, "bankAccounts", "view"))) return jsonError("Forbidden", 403);

  let db;

  try {
    db = await readDbStrict();
  } catch (error) {
    console.error("[company-bank-accounts][GET] Database read failed:", error);
    return jsonError("تعذر تحميل الحسابات البنكية من قاعدة البيانات.", 503);
  }

  const activeAccounts = (db.companyBankAccounts || []).filter((a: any) => a && a.isActive !== false);
  const isValidAccount = (a: any) => a.accountType === "platform"
    ? typeof a.id === "string" && !!a.id.trim() && !!String(a.platformName || "").trim() && !!String(a.platformAccount || "").trim() && ["USDT", "BTC", "ETH"].includes(String(a.currency || "").toUpperCase())
    : typeof a.id === "string" && !!a.id.trim() &&
      typeof a.bankName === "string" && !!a.bankName.trim() &&
      typeof a.accountHolder === "string" && !!a.accountHolder.trim() &&
      typeof a.iban === "string" && validateIban(a.iban) &&
      ALLOWED_CURRENCIES.includes(String(a.currency || "").toUpperCase());
  const directoryCountries = db.bankDirectoryCountries || [];
  const directoryBanks = db.bankDirectory || [];
  const normalizeBankName = (value: unknown) => String(value || "")
    .normalize("NFKC")
    .trim()
    .replace(/[\s\u0640]+/g, " ")
    .toLocaleLowerCase();
  const accounts = activeAccounts
    .filter(isValidAccount)
    .flatMap((a: any) => {
      const currency = String(a.currency || "SAR").toUpperCase();
      const ibanCountryCode = String(a.iban || "").replace(/\s+/g, "").slice(0, 2).toUpperCase();
      // The IBAN country prefix is the reliable country signal for old records.
      // Keep the original stored fields untouched; this is response-only enrichment.
      const bankCountryCode = /^[A-Z]{2}$/.test(ibanCountryCode)
        ? ibanCountryCode
        : String(a.bankCountryCode || "").toUpperCase();
      const explicitBank = a.bankDirectoryId
        ? directoryBanks.find((bank: any) => bank.id === a.bankDirectoryId)
        : null;
      const matchedBank = explicitBank || directoryBanks.find((bank: any) =>
        bank.countryCode === bankCountryCode &&
        normalizeBankName(bank.name) === normalizeBankName(a.bankName) &&
        (bank.supportedCurrencies || []).includes(currency)
      );
      const matchedCountry = directoryCountries.find((country: any) => country.code === bankCountryCode);
      // A deliberately disabled directory entry must not be offered to investors.
      if (matchedBank && (matchedBank.isActive === false || !matchedCountry || matchedCountry.isActive === false)) return [];
      if (matchedBank && (
        matchedBank.countryCode !== bankCountryCode ||
        !(matchedBank.supportedCurrencies || []).includes(currency)
      )) return [];
      return [{
        id: a.id,
        bankName: matchedBank?.name || a.bankName,
        accountHolder: a.accountHolder,
        iban: String(a.iban || "").replace(/\s+/g, "").toUpperCase(),
        swiftCode: a.swiftCode || "",
        currency,
        isDefault: !!a.isDefault,
        isActive: a.isActive !== false,
        createdAt: a.createdAt,
        bankDirectoryId: matchedBank?.id || a.bankDirectoryId || "",
        bankCountryCode,
        bankCountryName: matchedCountry?.name || "",
        bankCountryNameEn: matchedCountry?.nameEn || "",
        bankCountryFlag: matchedCountry?.flag || "",
        bankSupportedCurrencies: matchedBank?.supportedCurrencies || [],
        logoUrl: a.logoUrl || matchedBank?.logoUrl || "",
      }];
    });

  return NextResponse.json(
    {
      accounts,
      platformAccounts: activeAccounts.filter((a: any) => a.accountType === "platform" && isValidAccount(a)).map((a: any) => ({
        id: a.id, accountType: "platform", platformName: a.platformName, platformAccount: a.platformAccount,
        walletAddress: a.walletAddress || a.platformAccount, network: a.network || "", currency: a.currency,
        min: a.min, max: a.max, decimals: a.decimals, usdRate: a.usdRate, logoUrl: a.logoUrl || "", isActive: true,
      })),
      ...(user.role === "manager" ? {
        invalidAccounts: activeAccounts.filter((a: any) => !isValidAccount(a)).map((a: any) => ({
          id: String(a.id || ""),
          bankName: String(a.bankName || "حساب بدون اسم"),
          currency: String(a.currency || ""),
          issues: a.accountType === "platform" ? [
            ...(!String(a.platformName || "").trim() ? ["اسم المنصة مفقود"] : []),
            ...(!String(a.platformAccount || "").trim() ? ["عنوان الاستقبال مفقود"] : []),
            ...(!["USDT", "BTC", "ETH"].includes(String(a.currency || "").toUpperCase()) ? ["عملة المنصة غير مدعومة"] : []),
          ] : [
            ...(!String(a.bankName || "").trim() ? ["اسم البنك مفقود"] : []),
            ...(!String(a.accountHolder || "").trim() ? ["اسم صاحب الحساب مفقود"] : []),
            ...(!validateIban(String(a.iban || "")) ? ["رقم IBAN غير صالح"] : []),
            ...(!ALLOWED_CURRENCIES.includes(String(a.currency || "").toUpperCase()) ? ["العملة غير مدعومة"] : []),
          ],
        })),
        managementAccounts: (db.companyBankAccounts || []).map((a: any) => ({
          ...a,
          issues: a.accountType === "platform" ? [
            ...(!String(a.platformName || "").trim() ? ["اسم المنصة مفقود"] : []),
            ...(!String(a.platformAccount || "").trim() ? ["عنوان الاستقبال مفقود"] : []),
            ...(!["USDT", "BTC", "ETH"].includes(String(a.currency || "").toUpperCase()) ? ["عملة المنصة غير مدعومة"] : []),
          ] : [
            ...(!String(a.bankName || "").trim() ? ["اسم البنك مفقود"] : []),
            ...(!String(a.accountHolder || "").trim() ? ["اسم صاحب الحساب مفقود"] : []),
            ...(!validateIban(String(a.iban || "")) ? ["رقم IBAN غير صالح"] : []),
            ...(!ALLOWED_CURRENCIES.includes(String(a.currency || "").toUpperCase()) ? ["العملة غير مدعومة"] : []),
          ],
        }))
      } : {})
    },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, max-age=0",
        Pragma: "no-cache",
      },
    }
  );
}

/**
 * POST — إضافة حساب بنكي للشركة.
 */
export async function POST(req: Request) {
  const user = await getUser();

  if (!user) {
    return jsonError("Unauthorized", 401);
  }

  if (user.role !== "manager" || !(await hasPermission(user, "bankAccounts", "create"))) {
    return jsonError("Forbidden — manager only", 403);
  }

  const body = await req.json().catch(() => null);

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return jsonError("بيانات الحساب غير صالحة", 400);
  }

  if (body.accountType === "platform") {
    const platformName = typeof body.platformName === "string" ? body.platformName.trim().slice(0, 80) : "";
    const platformAccount = typeof body.platformAccount === "string" ? body.platformAccount.trim().slice(0, 220) : "";
    const currency = String(body.currency || "").trim().toUpperCase();
    const network = typeof body.network === "string" ? body.network.trim().slice(0, 40) : "";
    const min = Number(body.min), max = Number(body.max), decimals = Number(body.decimals), usdRate = Number(body.usdRate);
    const logoUrl = typeof body.logoUrl === "string" ? body.logoUrl.trim() : "";
    if (!platformName || !platformAccount || !["USDT", "BTC", "ETH"].includes(currency)) return jsonError("اسم المنصة وعنوان الاستقبال والعملة مطلوبة", 400);
    if (!Number.isFinite(min) || min <= 0 || !Number.isFinite(max) || max < min || !Number.isInteger(decimals) || decimals < 0 || decimals > 12 || !Number.isFinite(usdRate) || usdRate <= 0) return jsonError("حدود المبلغ أو سعر الصرف غير صالح", 400);
    if (logoUrl) { try { if (new URL(logoUrl).protocol !== "https:") return jsonError("رابط الشعار يجب أن يستخدم HTTPS", 400); } catch { return jsonError("رابط الشعار غير صالح", 400); } }
    let db;
    try { db = await readDbStrict(); } catch { return jsonError("تعذر قراءة الحسابات المحفوظة", 503); }
    db.companyBankAccounts = db.companyBankAccounts || [];
    if (db.companyBankAccounts.some((item: any) => item.accountType === "platform" && item.isActive !== false && String(item.platformAccount || "").toLowerCase() === platformAccount.toLowerCase() && String(item.network || "") === network)) return jsonError("وجهة المنصة مسجلة بالفعل", 409);
    const now = new Date().toISOString();
    const account = { id: `CPA-${randomUUID()}`, accountType: "platform" as const, platformName, platformAccount, walletAddress: platformAccount, currency, network, min, max, decimals, usdRate, logoUrl, isActive: true, isDefault: false, createdAt: now };
    db.companyBankAccounts.push(account as any);
    db.auditLog = db.auditLog || [];
    db.auditLog.push({ id: `AUD-${randomUUID()}`, timestamp: now, actor: user.name || user.email || "المدير", actorRole: "manager", action: "إضافة وجهة استقبال عبر منصة", entityId: account.id, entityName: platformName, details: `${currency} · ${network}` });
    try { await writeDb(db); } catch (error) { console.error("[company-bank-accounts][POST] Platform save failed:", error); return jsonError("فشل حفظ وجهة المنصة", 503); }
    return NextResponse.json({ ok: true, account }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  }

  const bankName =
    typeof body.bankName === "string" ? body.bankName.trim() : "";

  const accountHolder =
    typeof body.accountHolder === "string"
      ? body.accountHolder.trim()
      : "";

  const rawIban = typeof body.iban === "string" ? body.iban : "";

  const cleanIban = rawIban.replace(/\s+/g, "").toUpperCase();

  const swiftCode =
    typeof body.swiftCode === "string"
      ? body.swiftCode.trim().toUpperCase()
      : "";

  const currency = String(body.currency || "SAR").toUpperCase().trim();
  const bankDirectoryId = typeof body.bankDirectoryId === "string" ? body.bankDirectoryId.trim() : "";
  const bankCountryCode = typeof body.bankCountryCode === "string" ? body.bankCountryCode.trim().toUpperCase() : cleanIban.slice(0, 2);

  if (!bankName || !accountHolder || !cleanIban) {
    return jsonError(
      "الحقول: اسم البنك، صاحب الحساب، IBAN مطلوبة",
      400
    );
  }

  if (!validateIban(cleanIban)) {
    return jsonError("رقم IBAN غير صالح", 400);
  }

  if (!ALLOWED_CURRENCIES.includes(currency)) {
    return jsonError("العملة المحددة غير مدعومة", 400);
  }

  if (swiftCode && !/^[A-Z0-9]{8}([A-Z0-9]{3})?$/.test(swiftCode)) {
    return jsonError("رمز SWIFT غير صالح", 400);
  }

  let db;

  try {
    db = await readDbStrict();
  } catch (error) {
    console.error("[company-bank-accounts][POST] Database read failed:", error);
    return jsonError("تعذر قراءة الحسابات البنكية. لم تتم الإضافة.", 503);
  }

  db.companyBankAccounts = db.companyBankAccounts || [];
  if (bankDirectoryId) {
    const directoryBank = findDirectoryBank(db, bankDirectoryId);
    const country = (db.bankDirectoryCountries || []).find((item: any) => item.code === bankCountryCode && item.isActive !== false);
    if (!directoryBank || directoryBank.countryCode !== bankCountryCode || !country || !(directoryBank.supportedCurrencies || []).includes(currency) || cleanIban.slice(0, 2) !== bankCountryCode) return jsonError("البنك أو الدولة أو العملة لا تتطابق مع بادئة IBAN", 400);
  }

  const duplicate = db.companyBankAccounts.some(
    (a: any) =>
      String(a.iban || "").replace(/\s+/g, "").toUpperCase() === cleanIban
  );

  if (duplicate) {
    return jsonError("هذا الـ IBAN مسجّل بالفعل", 400);
  }

  const activeAccounts = db.companyBankAccounts.filter(
    (a: any) => a.isActive !== false
  );

  const isFirst = activeAccounts.length === 0;
  const willBeDefault = body.isDefault === true || isFirst;

  if (willBeDefault) {
    db.companyBankAccounts.forEach((a: any) => {
      a.isDefault = false;
    });
  }

  const now = new Date().toISOString();

  const newAccount = {
    id: `CBA-${randomUUID()}`,
    bankName,
    accountHolder,
    iban: cleanIban,
    accountType: "bank" as const,
    bankDirectoryId: bankDirectoryId || undefined,
    bankCountryCode,
    logoUrl: typeof body.logoUrl === "string" ? body.logoUrl : "",
    swiftCode,
    currency,
    isDefault: willBeDefault,
    isActive: true,
    createdAt: now,
  };

  db.companyBankAccounts.push(newAccount);
  normalizeDefault(db.companyBankAccounts, willBeDefault ? newAccount.id : undefined);

  db.auditLog = db.auditLog || [];

  db.auditLog.push({
    id: `AUD-${randomUUID()}`,
    timestamp: now,
    actor: user.name || user.email || "المدير",
    actorRole: "manager",
    action: "إضافة حساب بنكي للشركة",
    entityId: newAccount.id,
    entityName: newAccount.bankName,
    details: `${newAccount.accountHolder} — ${newAccount.iban.slice(0, 8)}...`,
  });

  try {
    await writeDb(db);
  } catch (error) {
    console.error("[company-bank-accounts][POST] Database write failed:", error);
    return jsonError("فشل حفظ الحساب البنكي. لم يتم تأكيد الإضافة.", 503);
  }

  return NextResponse.json(
    { ok: true, account: newAccount },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}
