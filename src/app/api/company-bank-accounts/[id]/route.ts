
export const dynamic = "force-dynamic";
export const revalidate = 0;

import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { readDbStrict, writeDb } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";
import { validateIban } from "@/lib/iban";

const ALLOWED_PLATFORM_CURRENCIES = ["USDT", "BTC", "ETH"];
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

function normalizeIban(value: string): string {
  return value.replace(/\s+/g, "").toUpperCase();
}


function chooseDefault(accounts: any[], preferredId?: string) {
  const active = accounts.filter((item) => item && item.isActive !== false);
  const selected =
    active.find((item) => item.id === preferredId) ||
    active.find((item) => item.isDefault === true) ||
    active[0];

  for (const item of accounts) item.isDefault = !!selected && item.id === selected.id;
}

async function getUser(): Promise<any | null> {
  return getSessionUser();
}

/**
 * PATCH — تعديل حساب بنكي.
 */
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getUser();

  if (!user) {
    return jsonError("Unauthorized", 401);
  }

  if (user.role !== "manager" || !(await hasPermission(user, "bankAccounts", "update"))) {
    return jsonError("Forbidden", 403);
  }

  const { id } = await params;
  const body = await req.json().catch(() => null);

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return jsonError("بيانات التعديل غير صالحة", 400);
  }

  let db;

  try {
    db = await readDbStrict();
  } catch (error) {
    console.error(
      "[company-bank-accounts][PATCH] Database read failed:",
      error
    );
    return jsonError("تعذر قراءة الحسابات البنكية.", 503);
  }

  const accounts = db.companyBankAccounts || [];
  const idx = accounts.findIndex((a: any) => a.id === id);

  if (idx === -1) {
    return jsonError("الحساب غير موجود", 404);
  }

  const account = accounts[idx];
  const isPlatform = account.accountType === "platform";
  if (!isPlatform && (body.bankDirectoryId !== undefined || body.bankCountryCode !== undefined || body.currency !== undefined || body.iban !== undefined)) {
    const bankDirectoryId = String(body.bankDirectoryId ?? account.bankDirectoryId ?? "").trim();
    const requestedCountryCode = String(body.bankCountryCode ?? account.bankCountryCode ?? "").trim().toUpperCase();
    const currency = String(body.currency ?? account.currency ?? "").trim().toUpperCase();
    const candidateIban = normalizeIban(String(body.iban ?? account.iban ?? ""));
    const bankCountryCode = candidateIban.slice(0, 2);
    if (bankDirectoryId) {
      const bank = (db.bankDirectory || []).find((item: any) => item.id === bankDirectoryId && item.isActive !== false);
      const country = (db.bankDirectoryCountries || []).find((item: any) => item.code === bankCountryCode && item.isActive !== false);
      if (!bank || !country || bank.countryCode !== bankCountryCode || (requestedCountryCode && requestedCountryCode !== bankCountryCode) || !(bank.supportedCurrencies || []).includes(currency)) return jsonError("البنك أو الدولة أو العملة لا تتطابق مع بادئة IBAN", 400);
      account.bankDirectoryId = bankDirectoryId;
      account.bankCountryCode = bankCountryCode;
    } else {
      // Explicitly choosing manual/unlisted bank detaches only the catalog link;
      // the receiving account itself and all historical references are retained.
      if (body.bankDirectoryId !== undefined) delete account.bankDirectoryId;
      if (/^[A-Z]{2}$/.test(bankCountryCode)) account.bankCountryCode = bankCountryCode;
    }
  }
  if (isPlatform) {
    if (body.platformName !== undefined) {
      if (typeof body.platformName !== "string" || !body.platformName.trim()) return jsonError("اسم المنصة مطلوب", 400);
      account.platformName = body.platformName.trim().slice(0, 80);
    }
    if (body.platformAccount !== undefined) {
      if (typeof body.platformAccount !== "string" || !body.platformAccount.trim()) return jsonError("عنوان الاستقبال مطلوب", 400);
      account.platformAccount = body.platformAccount.trim().slice(0, 220);
      account.walletAddress = account.platformAccount;
    }
    if (body.currency !== undefined) {
      const currency = String(body.currency).toUpperCase().trim();
      if (!ALLOWED_PLATFORM_CURRENCIES.includes(currency)) return jsonError("عملة المنصة غير مدعومة", 400);
      account.currency = currency;
    }
    if (body.network !== undefined) account.network = String(body.network).trim().slice(0, 40);
    if (body.logoUrl !== undefined) {
      const logoUrl = String(body.logoUrl || "").trim();
      if (logoUrl) { try { if (new URL(logoUrl).protocol !== "https:") return jsonError("رابط الشعار يجب أن يستخدم HTTPS", 400); } catch { return jsonError("رابط الشعار غير صالح", 400); } }
      account.logoUrl = logoUrl;
    }
    if (body.min !== undefined) account.min = Number(body.min);
    if (body.max !== undefined) account.max = Number(body.max);
    if (body.decimals !== undefined) account.decimals = Number(body.decimals);
    if (body.usdRate !== undefined) account.usdRate = Number(body.usdRate);
    if (body.isActive !== undefined && typeof body.isActive !== "boolean") return jsonError("حالة الحساب غير صالحة", 400);
    if (body.isActive !== undefined) account.isActive = body.isActive;
    if (!Number.isFinite(account.min) || Number(account.min) <= 0 || !Number.isFinite(account.max) || Number(account.max) < Number(account.min) || !Number.isInteger(account.decimals) || Number(account.decimals) < 0 || !Number.isFinite(account.usdRate) || Number(account.usdRate) <= 0) return jsonError("حدود المنصة أو سعر الصرف غير صالح", 400);
    account.updatedAt = new Date().toISOString();
    try { await writeDb(db); } catch (error) { console.error("[company-bank-accounts][PATCH] Platform update failed:", error); return jsonError("فشل حفظ تعديلات المنصة", 503); }
    return NextResponse.json({ ok: true, account }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  }

  if (body.bankName !== undefined) {
    if (
      typeof body.bankName !== "string" ||
      !body.bankName.trim()
    ) {
      return jsonError("اسم البنك لا يمكن أن يكون فارغاً", 400);
    }

    account.bankName = body.bankName.trim();
  }

  if (body.accountHolder !== undefined) {
    if (
      typeof body.accountHolder !== "string" ||
      !body.accountHolder.trim()
    ) {
      return jsonError("صاحب الحساب لا يمكن أن يكون فارغاً", 400);
    }

    account.accountHolder = body.accountHolder.trim();
  }

  if (body.iban !== undefined) {
    if (typeof body.iban !== "string") {
      return jsonError("رقم IBAN غير صالح", 400);
    }
    const cleanIban = normalizeIban(body.iban);
    if (!validateIban(cleanIban)) {
      return jsonError("رقم IBAN غير صالح", 400);
    }
    const duplicate = accounts.some(
      (a: any) =>
        a.id !== id &&
        normalizeIban(String(a.iban || "")) === cleanIban
    );
    if (duplicate) return jsonError("هذا الـ IBAN مسجّل بالفعل", 409);
    account.iban = cleanIban;
  }

  if (body.swiftCode !== undefined) {
    const swift = typeof body.swiftCode === "string"
      ? body.swiftCode.trim().toUpperCase()
      : "";
    if (swift && !/^[A-Z0-9]{8}([A-Z0-9]{3})?$/.test(swift)) {
      return jsonError("رمز SWIFT غير صالح", 400);
    }
    account.swiftCode = swift;
  }

  if (body.currency !== undefined) {
    const currency = String(body.currency).toUpperCase().trim();

    if (!ALLOWED_CURRENCIES.includes(currency)) {
      return jsonError("العملة المحددة غير مدعومة", 400);
    }

    account.currency = currency;
  }

  if (body.isDefault !== undefined && typeof body.isDefault !== "boolean") {
    return jsonError("قيمة الحساب الافتراضي غير صالحة", 400);
  }
  if (body.isActive !== undefined && typeof body.isActive !== "boolean") {
    return jsonError("حالة الحساب غير صالحة", 400);
  }

  // [F5] رفض التركيب المتناقض قبل أي تعديل على الذاكرة.
  if (body.isActive === false && body.isDefault === true) {
    return jsonError("لا يمكن اختيار حساب غير نشط كحساب افتراضي", 400);
  }

  if (body.isActive === false) {
    const activeAccounts = accounts.filter((a: any) => a.isActive !== false);
    if (activeAccounts.length <= 1) {
      return jsonError("لا يمكن تعطيل آخر حساب نشط", 400);
    }
    account.isActive = false;
    account.isDefault = false;
  } else if (body.isActive === true) {
    account.isActive = true;
    delete account.archivedAt;
    delete account.archivedBy;
  }

  if (body.isDefault === true && account.isActive === false) {
    return jsonError("لا يمكن اختيار حساب غير نشط كحساب افتراضي", 400);
  }

  if (body.isDefault === true) {
    chooseDefault(accounts, id);
  } else if (body.isDefault === false && account.isDefault) {
    account.isDefault = false;
    chooseDefault(accounts);
  } else {
    chooseDefault(accounts);
  }

  try {
    await writeDb(db);
  } catch (error) {
    console.error(
      "[company-bank-accounts][PATCH] Database write failed:",
      error
    );
    return jsonError("فشل حفظ التعديلات البنكية.", 503);
  }

  return NextResponse.json(
    { ok: true, account },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}

/**
 * DELETE — حذف حساب بنكي.
 */
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getUser();

  if (!user) {
    return jsonError("Unauthorized", 401);
  }

  if (user.role !== "manager" || !(await hasPermission(user, "bankAccounts", "delete"))) {
    return jsonError("Forbidden", 403);
  }

  const { id } = await params;

  let db;

  try {
    db = await readDbStrict();
  } catch (error) {
    console.error(
      "[company-bank-accounts][DELETE] Database read failed:",
      error
    );
    return jsonError("تعذر قراءة الحسابات البنكية.", 503);
  }

  const accounts = db.companyBankAccounts || [];
  const idx = accounts.findIndex((a: any) => a.id === id);

  if (idx === -1) {
    return jsonError("الحساب غير موجود", 404);
  }

  const removed = accounts[idx];
  if (removed.isActive === false && removed.archivedAt) {
    return NextResponse.json({ ok: true, archived: true, duplicate: true });
  }
  const activeAccounts = accounts.filter((a: any) => a.isActive !== false);
  if (removed.isActive !== false && activeAccounts.length <= 1) {
    return jsonError("لا يمكن حذف آخر حساب نشط؛ عطّله بعد إضافة حساب بديل", 400);
  }

  const now = new Date().toISOString();
  removed.isActive = false;
  removed.isDefault = false;
  removed.archivedAt = now;
  removed.archivedBy = user.email;
  chooseDefault(accounts);

  db.auditLog = db.auditLog || [];

  db.auditLog.push({
    id: `AUD-${randomUUID()}`,
    timestamp: now,
    actor: user.name || user.email || "المدير",
    actorRole: "manager",
    action: "أرشفة حساب بنكي للشركة",
    entityId: removed.id,
    entityName: removed.bankName,
    details: `${removed.accountHolder} — ${String(
      removed.iban || ""
    ).slice(0, 8)}...`,
  });

  try {
    await writeDb(db);
  } catch (error) {
    console.error(
      "[company-bank-accounts][DELETE] Database write failed:",
      error
    );
    return jsonError("فشل حذف الحساب البنكي.", 503);
  }

  return NextResponse.json(
    { ok: true, archived: true },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}
