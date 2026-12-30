export const dynamic = "force-dynamic";
export const revalidate = 0;

import { NextResponse } from "next/server";
import { readDbStrict, writeDb } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";
import { randomUUID } from "node:crypto";
import { fetchExchangeRatesDetailed, SAR_TO_USD } from "@/lib/currency";
import { appendNotification } from "@/lib/notifications";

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

/** ISO 13616 MOD-97 IBAN checksum validation. */
function isValidIban(value: string): boolean {
  const clean = normalizeIban(value);
  if (
    clean.length < 15 ||
    clean.length > 34 ||
    !/^[A-Z]{2}\d{2}[A-Z0-9]+$/.test(clean)
  ) {
    return false;
  }

  const rearranged = clean.slice(4) + clean.slice(0, 4);
  let remainder = 0;
  for (const char of rearranged) {
    const expanded =
      char >= "A" && char <= "Z"
        ? String(char.charCodeAt(0) - 55)
        : char;
    for (const digit of expanded) {
      remainder = (remainder * 10 + Number(digit)) % 97;
    }
  }
  return remainder === 1;
}

const BANK_CURRENCY_DECIMALS: Record<string, number> = {
  SAR: 2,
  AED: 2,
  KWD: 3,
  QAR: 2,
  BHD: 3,
  OMR: 3,
};

const FALLBACK_WITHDRAW_CRYPTOS = [
  { id: "usdt-trc20", currency: "USDT", network: "TRC20", min: 10, max: 100000, decimals: 3, usdRate: 1 },
  { id: "usdt-erc20", currency: "USDT", network: "ERC20", min: 20, max: 100000, decimals: 3, usdRate: 1 },
  { id: "usdt-bep20", currency: "USDT", network: "BEP20", min: 1, max: 1000, decimals: 3, usdRate: 1 },
  { id: "btc", currency: "BTC", network: "Bitcoin", min: 0.0005, max: 5, decimals: 6, usdRate: 65000 },
  { id: "eth", currency: "ETH", network: "ERC20", min: 0.01, max: 50, decimals: 6, usdRate: 3500 },
  { id: "bnb", currency: "BNB", network: "BEP20", min: 0.1, max: 100, decimals: 6, usdRate: 600 },
];

async function getUser() {
  return getSessionUser();
}

/**
 * GET — المدير يرى جميع الطلبات.
 * المستثمر يرى طلباته فقط.
 */
export async function GET() {
  const user = await getUser();

  if (!user) {
    return jsonError("Unauthorized", 401);
  }

  let db;

  try {
    db = await readDbStrict();
  } catch (error) {
    console.error("[requests][GET] Database read failed:", error);
    return jsonError("تعذر الاتصال بقاعدة البيانات. حاول مرة أخرى.", 503);
  }

  const isManager = user.role === "manager";
  if (isManager && !(await hasPermission(user, "requests", "view")))
    return jsonError("Forbidden", 403);

  const sortByCreatedDesc = (arr: any[]) =>
    arr.slice().sort((a: any, b: any) => {
      const ta = new Date(a.createdAt || 0).getTime();
      const tb = new Date(b.createdAt || 0).getTime();
      return tb - ta;
    });

  if (isManager) {
    return NextResponse.json(
      { requests: sortByCreatedDesc(db.requests || []), scope: "all" },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  }

  const investor = (db.investors || []).find(
    (i: any) =>
      (user.investorId && i.id === user.investorId) ||
      (user.email &&
        String(i.email || "").toLowerCase() ===
          String(user.email).toLowerCase())
  );

  if (!investor) {
    return NextResponse.json(
      { requests: [], scope: "investor" },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  }

  const myRequests = sortByCreatedDesc(
    (db.requests || []).filter((r: any) => r.investorId === investor.id)
  );

  return NextResponse.json(
    {
      requests: myRequests,
      scope: "investor",
      investorId: investor.id,
      investorNumber: investor.id,
    },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}

/**
 * POST — إنشاء طلب جديد للمستثمر.
 */
export async function POST(req: Request) {
  const user = await getUser();

  if (!user) return jsonError("Unauthorized", 401);
  if (user.role !== "investor") {
    return jsonError("المستثمر فقط يستطيع إنشاء الطلب", 403);
  }
  if (!(await hasPermission(user, "requests", "create")))
    return jsonError("لا تملك صلاحية إنشاء طلب", 403);

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return jsonError("بيانات الطلب غير صالحة", 400);
  }

  const allowedTypes = ["withdraw", "deposit", "inquiry", "update"];
  if (!allowedTypes.includes(body.type)) {
    return jsonError("نوع طلب غير صالح", 400);
  }

  let db;
  try {
    db = await readDbStrict();
  } catch (error) {
    console.error("[requests][POST] Database read failed:", error);
    return jsonError("تعذر الاتصال بقاعدة البيانات. لم يتم إنشاء الطلب.", 503);
  }

  const investor = user.investorId
    ? (db.investors || []).find((item: any) => item.id === user.investorId)
    : (db.investors || []).find(
        (item: any) =>
          String(item.email || "").toLowerCase() ===
          String(user.email || "").toLowerCase()
      );

  if (!investor) return jsonError("المستثمر غير موجود", 404);

  if (
    user.investorId &&
    user.email &&
    String(investor.email || "").toLowerCase() !==
      String(user.email).toLowerCase()
  ) {
    return jsonError("تعارض في هوية المستثمر. أعد تسجيل الدخول.", 403);
  }

  if (investor.status === "suspended")
    return jsonError("الحساب موقوف ولا يمكنه إنشاء طلبات", 403);

  const note =
    typeof body.note === "string" ? body.note.trim().slice(0, 1000) : "";
  const submittedDetails =
    body.details &&
    typeof body.details === "object" &&
    !Array.isArray(body.details)
      ? body.details
      : null;

  let amount: number | undefined;
  let details: Record<string, any> | undefined;
  let originalAmount: number | undefined;
  let originalCurrency: string | undefined;

  if (body.type === "deposit") {
    if (!submittedDetails) return jsonError("تفاصيل الإيداع مطلوبة", 400);

    const senderName = String(submittedDetails.accountHolder || "").trim();
    const requestReference = String(
      submittedDetails.requestReference || ""
    ).trim();
    const transferReference = String(
      submittedDetails.transferReference || ""
    ).trim();
    const destinationType = submittedDetails.destinationType;

    if (!senderName || senderName.length > 120) {
      return jsonError("اسم المرسل مطلوب وبطول صالح", 400);
    }
    if (!requestReference || requestReference.length > 80) {
      return jsonError("الرقم المرجعي للطلب غير صالح", 400);
    }
    if (
      (db.requests || []).some(
        (item: any) =>
          item?.details?.requestReference === requestReference
      )
    ) {
      return jsonError("رقم الطلب المرجعي مستخدم مسبقاً", 409);
    }
    if (transferReference.length > 120) {
      return jsonError("رقم مرجع التحويل طويل أكثر من اللازم", 400);
    }

    originalAmount = Number(submittedDetails.originalAmount);
    if (
      !Number.isFinite(originalAmount) ||
      originalAmount <= 0 ||
      originalAmount > 1_000_000_000_000
    ) {
      return jsonError("مبلغ الإيداع الأصلي غير صالح", 400);
    }

    if (destinationType === "bank") {
      const accountId = String(
        submittedDetails.destinationBankAccountId || ""
      ).trim();
      if (!accountId)
        return jsonError("يجب تحديد حساب الاستقبال البنكي", 400);

      const account = (db.companyBankAccounts || []).find(
        (item: any) => item.id === accountId && item.isActive !== false
      );
      if (!account)
        return jsonError(
          "حساب الاستقبال غير موجود أو غير نشط. حدّث الصفحة واختر حساباً آخر.",
          409
        );

      const allowedCurrencies = ["SAR", "AED", "KWD", "QAR", "BHD", "OMR"];
      const currency = String(account.currency || "").toUpperCase();
      const iban = normalizeIban(String(account.iban || ""));
      const swiftCode = String(account.swiftCode || "")
        .trim()
        .toUpperCase();
      if (
        !allowedCurrencies.includes(currency) ||
        !String(account.bankName || "").trim() ||
        !String(account.accountHolder || "").trim() ||
        !isValidIban(iban) ||
        (swiftCode !== "" &&
          !/^[A-Z0-9]{8}([A-Z0-9]{3})?$/.test(swiftCode))
      ) {
        return jsonError(
          "بيانات حساب الاستقبال البنكي غير مكتملة أو غير صالحة",
          409
        );
      }

      if (account.bankDirectoryId) {
        const ibanCountryCode = iban.slice(0, 2);
        const bank = (db.bankDirectory || []).find(
          (item: any) =>
            item.id === account.bankDirectoryId && item.isActive !== false
        );
        const country = (db.bankDirectoryCountries || []).find(
          (item: any) =>
            item.code === ibanCountryCode && item.isActive !== false
        );
        const currencyEnabled = (db.supportedCurrencies || []).some(
          (item: any) =>
            item.code === currency && item.isActive !== false
        );
        if (
          !bank ||
          !country ||
          bank.countryCode !== ibanCountryCode ||
          !(bank.supportedCurrencies || []).includes(currency) ||
          !currencyEnabled
        )
          return jsonError(
            "البنك أو العملة المرتبطة بالحساب لم تعد مفعلة أو لا تطابق دولة IBAN",
            409
          );
      }
      const allowedDecimals = BANK_CURRENCY_DECIMALS[currency];
      if (
        Number(originalAmount.toFixed(allowedDecimals)) !== originalAmount
      ) {
        return jsonError(
          `المبلغ يتجاوز دقة العملة ${currency} المسموحة (${allowedDecimals} منازل عشرية)`,
          400
        );
      }

      if (
        transferReference &&
        (db.requests || []).some(
          (item: any) =>
            item?.type === "deposit" &&
            item?.details?.destinationType === "bank" &&
            item?.details?.destinationBankAccountId === account.id &&
            String(item?.details?.transferReference || "")
              .trim()
              .toUpperCase() === transferReference.toUpperCase()
        )
      ) {
        return jsonError(
          "رقم مرجع الحوالة مستخدم مسبقاً لهذا الحساب",
          409
        );
      }

      const snapshot = await fetchExchangeRatesDetailed();
      const rate =
        snapshot.rates[currency as keyof typeof snapshot.rates];
      if (!Number.isFinite(rate) || rate <= 0) {
        return jsonError("تعذر الحصول على سعر صرف صالح لهذه العملة", 503);
      }

      amount =
        Math.round(
          ((originalAmount / rate) / SAR_TO_USD + Number.EPSILON) * 100
        ) / 100;
      if (!Number.isFinite(amount) || amount <= 0) {
        return jsonError(
          "تعذر حساب القيمة المعادلة بالريال السعودي",
          400
        );
      }

      originalCurrency = currency;
      details = {
        destinationType: "bank",
        destinationCategory: currency === "SAR" ? "saudi" : "gulf",
        destinationBankAccountId: account.id,
        destinationName: String(account.bankName).trim(),
        destinationAccountHolder: String(account.accountHolder).trim(),
        destinationIban: iban,
        swiftCode,
        currency,
        originalAmount,
        amount: `${originalAmount} ${currency}`,
        accountHolder: senderName,
        requestReference,
        ...(transferReference ? { transferReference } : {}),
        note,
        exchangeRate: {
          source: snapshot.source,
          fetchedAt: snapshot.fetchedAt,
          currencyUnitsPerUSD: rate,
          sarPerUSD: 1 / SAR_TO_USD,
        },
      };
    } else if (
      destinationType === "platform" &&
      submittedDetails.destinationCategory === "saved-platform"
    ) {
      const platformAccountId = String(
        submittedDetails.destinationPlatformAccountId || ""
      );
      const platformAccount = (db.companyBankAccounts || []).find(
        (item: any) =>
          item.id === platformAccountId &&
          item.accountType === "platform" &&
          item.isActive !== false
      );
      if (!platformAccount)
        return jsonError("وجهة المنصة غير موجودة أو معطلة", 409);
      const cryptoOptions = (db.companyPaymentMethods || []).filter(
        (item: any) =>
          item.isActive !== false && item.depositEnabled !== false
      );
      const optionId = String(submittedDetails.cryptoOptionId || "");
      const option = cryptoOptions.find((item: any) => item.id === optionId);
      const catalogUsdRate = Number(option?.usdRate);
      const platform = String(
        submittedDetails.destinationPlatformName || ""
      ).trim();
      const platformRecord = (db.companyPaymentPlatforms || []).find(
        (item: any) =>
          String(item.name || "").toLowerCase() ===
            platform.toLowerCase() && item.isActive !== false
      );
      const currencyEnabled = (db.supportedCurrencies || []).some(
        (item: any) =>
          String(item.code || "").toUpperCase() ===
            String(option?.currency || "").toUpperCase() &&
          item.isActive !== false
      );

      if (
        !option ||
        !platformRecord ||
        !currencyEnabled ||
        String(platformRecord.name) !== String(platformAccount.platformName)
      ) {
        return jsonError(
          "منصة أو شبكة الإيداع الرقمي غير مفعلة من لوحة المدير",
          400
        );
      }
      const canonicalCurrency = String(
        platformAccount.currency || ""
      ).toUpperCase();
      const canonicalNetwork = String(platformAccount.network || "");
      const canonicalWallet = String(
        platformAccount.walletAddress || platformAccount.platformAccount || ""
      );
      const optionUsdRate = Number(
        platformAccount.usdRate || catalogUsdRate
      );
      if (
        !canonicalWallet ||
        !option.depositAddress ||
        !Number.isFinite(optionUsdRate) ||
        optionUsdRate <= 0 ||
        !Number.isFinite(catalogUsdRate) ||
        catalogUsdRate <= 0
      ) {
        return jsonError(
          "وجهة الإيداع أو سعر الصرف غير مكتمل في إعدادات المدير",
          409
        );
      }
      if (
        String(submittedDetails.currency || "").toUpperCase() !==
          canonicalCurrency ||
        canonicalCurrency !== String(option.currency || "").toUpperCase() ||
        String(submittedDetails.network || "") !== canonicalNetwork ||
        canonicalNetwork !== String(option.network || "") ||
        String(submittedDetails.destinationWalletAddress || "") !==
          canonicalWallet
      ) {
        return jsonError(
          "بيانات منصة الاستقبال لا تطابق الوجهة المحفوظة",
          400
        );
      }
      if (
        transferReference &&
        (db.requests || []).some(
          (item: any) =>
            item?.type === "deposit" &&
            item?.details?.destinationType === "platform" &&
            item?.details?.cryptoOptionId === optionId &&
            String(item?.details?.transferReference || "")
              .trim()
              .toUpperCase() === transferReference.toUpperCase()
        )
      ) {
        return jsonError(
          "معرّف معاملة التحويل الرقمي مستخدم مسبقاً لهذه الشبكة",
          409
        );
      }
      if (
        originalAmount <
          Math.max(Number(option.min), Number(platformAccount.min)) ||
        originalAmount >
          Math.min(Number(option.max), Number(platformAccount.max)) ||
        Number(originalAmount.toFixed(option.decimals)) !== originalAmount
      ) {
        return jsonError(
          "مبلغ العملة الرقمية خارج النطاق أو الدقة المسموحة",
          400
        );
      }

      amount =
        Math.round(
          ((originalAmount * optionUsdRate) / SAR_TO_USD +
            Number.EPSILON) *
            100
        ) / 100;
      if (!Number.isFinite(amount) || amount <= 0) {
        return jsonError(
          "تعذر حساب القيمة المعادلة بالريال السعودي",
          400
        );
      }

      originalCurrency = option.currency;
      details = {
        destinationType: "platform",
        destinationCategory: "saved-platform",
        cryptoOptionId: optionId,
        destinationPlatformName: String(platformAccount.platformName),
        sourcePlatformName: String(
          submittedDetails.sourcePlatformName || ""
        ),
        destinationName: String(platformAccount.platformName),
        destinationPlatformAccountId: platformAccount.id,
        destinationWalletAddress: canonicalWallet,
        network: option.network,
        currency: option.currency,
        originalAmount,
        amount: `${originalAmount} ${option.currency}`,
        accountHolder: senderName,
        requestReference,
        ...(transferReference ? { transferReference } : {}),
        note,
        cryptoPricing: {
          source: "manager-payment-catalog",
          usdPerUnit: optionUsdRate,
        },
      };
    } else if (
      destinationType === "platform" &&
      submittedDetails.destinationCategory === "crypto"
    ) {
      const cryptoOptionId = String(
        submittedDetails.cryptoOptionId || ""
      ).trim();
      const fallbackCrypto = FALLBACK_WITHDRAW_CRYPTOS.find(
        (item: any) => item.id === cryptoOptionId
      );
      const dbCrypto = (db.companyPaymentMethods || []).find(
        (item: any) => item.id === cryptoOptionId
      );

      const crypto = dbCrypto || fallbackCrypto;
      if (!crypto) {
        return jsonError("العملة الرقمية المختارة غير مدعومة", 400);
      }
      if (dbCrypto && dbCrypto.depositEnabled === false) {
        return jsonError("عملة الإيداع الرقمية معطلة من لوحة المدير", 403);
      }

      const cryptoUsdRate = Number(crypto.usdRate);
      if (!Number.isFinite(cryptoUsdRate) || cryptoUsdRate <= 0) {
        return jsonError("سعر صرف العملة غير مضبوط", 409);
      }

      const walletAddress = String(
        submittedDetails.destinationWalletAddress || ""
      ).trim();
      const network = String(submittedDetails.network || "");

      const addressValid =
        network === "ERC20" || network === "BEP20"
          ? /^0x[a-fA-F0-9]{40}$/.test(walletAddress)
          : network === "TRC20"
            ? /^T[a-zA-Z0-9]{33}$/.test(walletAddress)
            : network === "Bitcoin"
              ? /^(bc1|[13])[a-zA-HJ-NP-Z0-9]{25,62}$/.test(walletAddress)
              : false;

      if (!addressValid || network !== crypto.network) {
        return jsonError("عنوان المحفظة أو الشبكة غير صالح", 400);
      }

      if (
        String(submittedDetails.currency || "").toUpperCase() !==
        crypto.currency
      ) {
        return jsonError("عملة الإيداع لا تطابق الخيار المحدد", 400);
      }

      if (
        originalAmount < crypto.min ||
        originalAmount > crypto.max ||
        Number(originalAmount.toFixed(crypto.decimals)) !== originalAmount
      ) {
        return jsonError(
          "مبلغ العملة الرقمية خارج النطاق أو الدقة المسموحة",
          400
        );
      }

      amount =
        Math.round(
          ((originalAmount * cryptoUsdRate) / SAR_TO_USD +
            Number.EPSILON) *
            100
        ) / 100;
      if (!Number.isFinite(amount) || amount <= 0) {
        return jsonError(
          "تعذر حساب القيمة المعادلة بالريال السعودي",
          400
        );
      }

      originalCurrency = crypto.currency;
      details = {
        destinationType: "platform",
        destinationCategory: "crypto",
        cryptoOptionId,
        destinationPlatformName: String(
          submittedDetails.destinationPlatformName || ""
        ),
        destinationName:
          String(submittedDetails.destinationPlatformName || "") ||
          crypto.currency,
        destinationWalletAddress: walletAddress,
        network,
        currency: crypto.currency,
        originalAmount,
        amount: `${originalAmount} ${crypto.currency}`,
        accountHolder: senderName,
        requestReference,
        ...(transferReference ? { transferReference } : {}),
        note,
        cryptoPricing: {
          source: dbCrypto ? "manager-payment-catalog" : "fallback-catalog",
          usdPerUnit: cryptoUsdRate,
        },
      };
    } else if (
      destinationType === "manual" &&
      submittedDetails.destinationCategory === "bank"
    ) {
      const senderBankCountry = String(
        submittedDetails.senderBankCountry || ""
      ).trim();
      const senderBankName = String(
        submittedDetails.senderBankName || ""
      ).trim();
      const allowedSenderCountries = [
        "السعودية",
        "الإمارات",
        "الكويت",
        "قطر",
        "البحرين",
        "عُمان",
      ];

      if (!allowedSenderCountries.includes(senderBankCountry)) {
        return jsonError("دولة بنك الإرسال غير مدعومة", 400);
      }
      if (!senderBankName || senderBankName.length > 150) {
        return jsonError("اسم بنك الإرسال غير صالح", 400);
      }

      const currency = String(submittedDetails.currency || "")
        .trim()
        .toUpperCase();
      const snapshot = await fetchExchangeRatesDetailed();
      const rate = snapshot.rates[currency as keyof typeof snapshot.rates];
      if (!Number.isFinite(rate) || rate <= 0) {
        return jsonError(
          "العملة غير مدعومة أو تعذر الحصول على سعر صرف صالح",
          400
        );
      }

      const currencyDecimals: Record<string, number> = {
        SAR: 2,
        AED: 2,
        KWD: 3,
        QAR: 2,
        BHD: 3,
        OMR: 3,
        USD: 2,
        EUR: 2,
        GBP: 2,
      };
      const allowedDecimals = currencyDecimals[currency];
      if (allowedDecimals === undefined) {
        return jsonError("العملة المختارة غير مدعومة للإيداع", 400);
      }
      if (
        Number(originalAmount.toFixed(allowedDecimals)) !== originalAmount
      ) {
        return jsonError(
          `المبلغ يتجاوز دقة العملة ${currency} المسموحة (${allowedDecimals} منازل عشرية)`,
          400
        );
      }

      if (
        transferReference &&
        (db.requests || []).some(
          (item: any) =>
            item?.type === "deposit" &&
            item?.details?.destinationType === "manual" &&
            item?.details?.destinationCategory === "bank" &&
            String(item?.details?.transferReference || "")
              .trim()
              .toUpperCase() === transferReference.toUpperCase()
        )
      ) {
        return jsonError("رقم مرجع الحوالة مستخدم مسبقاً", 409);
      }

      amount =
        Math.round(
          ((originalAmount / rate) / SAR_TO_USD + Number.EPSILON) * 100
        ) / 100;
      if (!Number.isFinite(amount) || amount <= 0) {
        return jsonError(
          "تعذر حساب القيمة المعادلة بالريال السعودي",
          400
        );
      }

      originalCurrency = currency;
      details = {
        destinationType: "manual",
        destinationCategory: "bank",
        senderBankCountry,
        senderBankName,
        destinationName: "",
        destinationAccountHolder: "",
        destinationIban: "",
        currency,
        originalAmount,
        amount: `${originalAmount} ${currency}`,
        accountHolder: senderName,
        requestReference,
        ...(transferReference ? { transferReference } : {}),
        note,
        exchangeRate: {
          source: snapshot.source,
          fetchedAt: snapshot.fetchedAt,
          currencyUnitsPerUSD: rate,
          sarPerUSD: 1 / SAR_TO_USD,
        },
      };
    } else {
      return jsonError("نوع وجهة الإيداع غير صالح", 400);
    }
  } else if (body.type === "withdraw") {
    const kycStatus = String(investor.kycStatus || "not_required");
    if (kycStatus === "pending" || kycStatus === "rejected") {
      return jsonError(
        "يجب إكمال التحقق من الهوية قبل تقديم طلب السحب",
        403
      );
    }
    if (!submittedDetails)
      return jsonError("بيانات وجهة السحب مطلوبة", 400);

    const destinationId = String(submittedDetails.destinationId || "");
    const senderName = String(submittedDetails.accountHolder || "").trim();
    const requestReference = String(
      submittedDetails.requestReference || ""
    ).trim();
    if (!senderName || senderName.length > 120)
      return jsonError("اسم المستفيد مطلوب وبطول صالح", 400);
    if (!requestReference || requestReference.length > 80)
      return jsonError("الرقم المرجعي لطلب السحب غير صالح", 400);
    if (
      (db.requests || []).some(
        (item: any) =>
          item?.details?.requestReference === requestReference
      )
    ) {
      return jsonError("رقم الطلب المرجعي مستخدم مسبقاً", 409);
    }

    originalAmount = Number(submittedDetails.originalAmount);
    if (
      !Number.isFinite(originalAmount) ||
      originalAmount <= 0 ||
      originalAmount > 1_000_000_000_000
    ) {
      return jsonError("مبلغ السحب الأصلي غير صالح", 400);
    }

    const withdrawalBanks: Record<
      string,
      { name: string; currency: string; min: number; max: number }
    > = {
      rajhi: {
        name: "مصرف الراجحي",
        currency: "SAR",
        min: 100,
        max: 500000,
      },
      snb: {
        name: "البنك الأهلي (SNB)",
        currency: "SAR",
        min: 100,
        max: 500000,
      },
      riyad: {
        name: "بنك الرياض",
        currency: "SAR",
        min: 100,
        max: 500000,
      },
      enbd: {
        name: "بنك الإمارات دبي الوطني",
        currency: "AED",
        min: 200,
        max: 100000,
      },
      qnb: {
        name: "بنك قطر الوطني (QNB)",
        currency: "QAR",
        min: 200,
        max: 100000,
      },
    };

    const withdrawalCryptos = (db.companyPaymentMethods || []).filter(
      (item: any) =>
        item.isActive !== false && item.withdrawEnabled !== false
    );
    const dbCrypto = withdrawalCryptos.find(
      (item: any) => item.id === destinationId
    );
    const fallbackCrypto = FALLBACK_WITHDRAW_CRYPTOS.find(
      (item: any) => item.id === destinationId
    );
    const withdrawalCrypto = dbCrypto || fallbackCrypto;
    const isFallbackCrypto = !dbCrypto && Boolean(fallbackCrypto);
    const disabledCrypto = (db.companyPaymentMethods || []).find(
      (item: any) =>
        item.id === destinationId && item.withdrawEnabled === false
    );

    if (withdrawalBanks[destinationId]) {
      const bank = withdrawalBanks[destinationId];
      const iban = String(submittedDetails.iban || "")
        .replace(/\s+/g, "")
        .toUpperCase();
      const validIban = (() => {
        if (
          iban.length < 15 ||
          iban.length > 34 ||
          !/^[A-Z]{2}\d{2}[A-Z0-9]+$/.test(iban)
        )
          return false;
        const rearranged = iban.slice(4) + iban.slice(0, 4);
        let remainder = 0;
        for (const char of rearranged) {
          const digits =
            char >= "A" && char <= "Z"
              ? String(char.charCodeAt(0) - 55)
              : char;
          for (const digit of digits) remainder = (remainder * 10 + Number(digit)) % 97;
        }
        return remainder === 1;
      })();
      if (!validIban)
        return jsonError("رقم IBAN للمستفيد غير صالح", 400);

      const bankPrefixes: Record<string, string> = {
        SAR: "SA",
        AED: "AE",
        QAR: "QA",
      };
      const expectedPrefix = bankPrefixes[bank.currency];
      if (expectedPrefix && !iban.startsWith(expectedPrefix)) {
        return jsonError(
          "IBAN لا يطابق بلد البنك " +
            bank.name +
            " — يجب أن يبدأ بـ " +
            expectedPrefix,
          400
        );
      }
      if (
        String(submittedDetails.destinationName || "") !== bank.name ||
        String(submittedDetails.currency || "").toUpperCase() !==
          bank.currency
      ) {
        return jsonError("بيانات البنك أو العملة لا تطابق الخيار المحدد", 400);
      }
      if (originalAmount < bank.min || originalAmount > bank.max) {
        return jsonError("مبلغ السحب خارج حدود البنك المحددة", 400);
      }

      const snapshot = await fetchExchangeRatesDetailed();
      const rate =
        snapshot.rates[bank.currency as keyof typeof snapshot.rates];
      if (!Number.isFinite(rate) || rate <= 0)
        return jsonError("تعذر الحصول على سعر صرف صالح", 503);
      amount =
        Math.round(
          ((originalAmount / rate) / SAR_TO_USD + Number.EPSILON) * 100
        ) / 100;
      originalCurrency = bank.currency;
      details = {
        destinationType: "bank",
        destinationId,
        destinationName: bank.name,
        currency: bank.currency,
        originalAmount,
        amount: `${originalAmount} ${bank.currency}`,
        accountHolder: senderName,
        iban,
        requestReference,
        note,
        exchangeRate: {
          source: snapshot.source,
          fetchedAt: snapshot.fetchedAt,
          currencyUnitsPerUSD: rate,
          sarPerUSD: 1 / SAR_TO_USD,
        },
      };
    } else if (withdrawalCrypto) {
      const crypto = withdrawalCrypto;

      if (!isFallbackCrypto) {
        const supportedCurrency = (db.supportedCurrencies || []).find(
          (item: any) =>
            String(item.code || "").toUpperCase() ===
              String(crypto.currency || "").toUpperCase() &&
            item.isActive !== false
        );
        if (
          !supportedCurrency ||
          (crypto as any).withdrawEnabled === false
        ) {
          return jsonError(
            "عملة السحب معطلة حالياً من لوحة المدير",
            403
          );
        }
      }

      const cryptoUsdRate = Number(crypto.usdRate);
      if (!Number.isFinite(cryptoUsdRate) || cryptoUsdRate <= 0)
        return jsonError(
          "سعر صرف العملة غير مضبوط من لوحة المدير",
          409
        );

      const walletAddress = String(
        submittedDetails.walletAddress || ""
      ).trim();
      const network = String(submittedDetails.network || "");

      const addressValid =
        network === "ERC20" || network === "BEP20"
          ? /^0x[a-fA-F0-9]{40}$/.test(walletAddress)
          : network === "TRC20"
            ? /^T[a-zA-Z0-9]{33}$/.test(walletAddress)
            : network === "Bitcoin"
              ? /^(bc1|[13])[a-zA-HJ-NP-Z0-9]{25,62}$/.test(walletAddress)
              : false;

      if (!addressValid || network !== crypto.network)
        return jsonError("عنوان المحفظة أو الشبكة غير صالح", 400);

      if (
        String(submittedDetails.currency || "").toUpperCase() !==
        crypto.currency
      ) {
        return jsonError("عملة السحب لا تطابق الخيار المحدد", 400);
      }

      if (
        originalAmount < crypto.min ||
        originalAmount > crypto.max ||
        Number(originalAmount.toFixed(crypto.decimals)) !== originalAmount
      ) {
        return jsonError(
          "مبلغ العملة الرقمية خارج النطاق أو الدقة المسموحة",
          400
        );
      }

      amount =
        Math.round(
          ((originalAmount * cryptoUsdRate) / SAR_TO_USD +
            Number.EPSILON) *
            100
        ) / 100;
      originalCurrency = crypto.currency;
      details = {
        destinationType: "platform",
        destinationId,
        destinationName: crypto.currency,
        currency: crypto.currency,
        originalAmount,
        amount: `${originalAmount} ${crypto.currency}`,
        accountHolder: senderName,
        walletAddress,
        network: crypto.network,
        requestReference,
        note,
        cryptoPricing: {
          source: isFallbackCrypto
            ? "fallback-catalog"
            : "manager-payment-catalog",
          usdPerUnit: cryptoUsdRate,
        },
      };
    } else {
      if (disabledCrypto)
        return jsonError(
          "عملة السحب معطلة حالياً من لوحة المدير",
          403
        );

      const savedAccount = (investor.bankAccounts || []).find(
        (b: any) => b.id === destinationId && b.isActive !== false
      );
      if (!savedAccount) {
        return jsonError("طريقة السحب المحددة غير مدعومة", 400);
      }
      const savedIban = normalizeIban(String(savedAccount.iban || ""));
      if (!isValidIban(savedIban)) {
        return jsonError(
          "IBAN الحساب المحفوظ غير صالح. حدّثه من صفحة الإعدادات.",
          409
        );
      }
      const ibanPrefixToCurrency: Record<string, string> = {
        SA: "SAR",
        AE: "AED",
        QA: "QAR",
        KW: "KWD",
        BH: "BHD",
        OM: "OMR",
        PA: "USD",
      };
      const PLATFORM_CURRENCIES = [
        "SAR",
        "USD",
        "AED",
        "KWD",
        "QAR",
        "BHD",
        "OMR",
      ];
      const detectedCurrency =
        ibanPrefixToCurrency[savedIban.slice(0, 2)];
      if (!detectedCurrency) {
        return jsonError("IBAN من دولة غير مدعومة للسحب.", 400);
      }
      if (!PLATFORM_CURRENCIES.includes(detectedCurrency)) {
        return jsonError(
          "عملة هذا IBAN (" +
            detectedCurrency +
            ") غير مدعومة على المنصة.",
          400
        );
      }
      const limitsByCurrency: Record<
        string,
        { min: number; max: number }
      > = {
        SAR: { min: 100, max: 500000 },
        AED: { min: 200, max: 100000 },
        QAR: { min: 200, max: 100000 },
        KWD: { min: 10, max: 5000 },
        BHD: { min: 10, max: 5000 },
        OMR: { min: 10, max: 5000 },
        USD: { min: 25, max: 100000 },
      };
      const savedLimit = limitsByCurrency[detectedCurrency];
      if (
        originalAmount < savedLimit.min ||
        originalAmount > savedLimit.max
      ) {
        return jsonError(
          `المبلغ خارج حدود السحب (${savedLimit.min} - ${savedLimit.max} ${detectedCurrency})`,
          400
        );
      }
      const savedAccountHolderOriginal = String(
        savedAccount.accountHolder || ""
      ).trim();
      const savedSnapshot = await fetchExchangeRatesDetailed();
      const savedRate =
        savedSnapshot.rates[
          detectedCurrency as keyof typeof savedSnapshot.rates
        ];
      if (!Number.isFinite(savedRate) || savedRate <= 0) {
        return jsonError("تعذر الحصول على سعر صرف صالح", 503);
      }
      amount =
        Math.round(
          ((originalAmount / savedRate) / SAR_TO_USD +
            Number.EPSILON) *
            100
        ) / 100;
      originalCurrency = detectedCurrency;
      details = {
        destinationType: "saved_bank",
        savedAccountId: savedAccount.id,
        destinationName: String(savedAccount.bankName || "").trim(),
        currency: detectedCurrency,
        originalAmount,
        amount: `${originalAmount} ${detectedCurrency}`,
        accountHolder: senderName,
        savedAccountHolder: savedAccountHolderOriginal,
        iban: savedIban,
        requestReference,
        note,
        exchangeRate: {
          source: savedSnapshot.source,
          fetchedAt: savedSnapshot.fetchedAt,
          currencyUnitsPerUSD: savedRate,
          sarPerUSD: 1 / SAR_TO_USD,
        },
      };
    }

    if (!Number.isFinite(amount) || amount <= 0)
      return jsonError("قيمة السحب المعادلة غير صالحة", 400);

    const currentBalance = Number(investor.balance || 0);
    const reservedWithdrawals = (db.requests || [])
      .filter(
        (item: any) =>
          item?.type === "withdraw" &&
          item.investorId === investor.id &&
          item.status === "approved"
      )
      .reduce(
        (sum: number, item: any) =>
          sum + Math.max(0, Number(item.amount) || 0),
        0
      );
    const availableBalance = currentBalance - reservedWithdrawals;
    if (!Number.isFinite(currentBalance) || amount > availableBalance) {
      return jsonError(
        "المبلغ يتجاوز الرصيد المتاح بعد احتساب طلبات السحب المعتمدة",
        409
      );
    }
  } else if (
    body.amount !== undefined &&
    body.amount !== null &&
    body.amount !== ""
  ) {
    amount = Number(body.amount);
    if (!Number.isFinite(amount) || amount < 0) {
      return jsonError("المبلغ غير صالح", 400);
    }
    details = submittedDetails || undefined;
  }

  const now = new Date().toISOString();
  const newRequest = {
    id: `REQ-${Date.now()}-${randomUUID()}`,
    investorId: investor.id,
    investorEmail: investor.email,
    investorName: investor.name,
    type: body.type,
    amount,
    ...(originalAmount !== undefined
      ? { originalAmount, originalCurrency }
      : {}),
    note,
    details,
    status: "pending",
    createdAt: now,
  };

  db.requests = [...(db.requests || []), newRequest];
  const isWithdrawal = newRequest.type === "withdraw";
  appendNotification(db, {
    sourceId: newRequest.id,
    audience: "manager",
    category: "financial",
    type: "request",
    event: "request-created",
    title: isWithdrawal ? "طلب سحب جديد" : "طلب إيداع جديد",
    description: `${investor.name || investor.email} — ${amount || 0} ر.س`,
    href: "/app/approvals",
    createdAt: now,
  });
  appendNotification(db, {
    sourceId: newRequest.id,
    audience: "investor",
    investorId: investor.id,
    category: "financial",
    type: "request",
    event: "request-received",
    title: isWithdrawal ? "تم استلام طلب السحب" : "تم استلام طلب الإيداع",
    description: `${amount || 0} ر.س`,
    href: "/portal/requests",
    createdAt: now,
  });

  try {
    await writeDb(db);
  } catch (error) {
    console.error("[requests][POST] Database write failed:", error);
    return jsonError(
      error instanceof Error && error.message.includes("conflict")
        ? "تغيرت البيانات أثناء إنشاء الطلب. أعد المحاولة."
        : "فشل حفظ الطلب. لم يتم تأكيد إنشائه.",
      503
    );
  }

  return NextResponse.json(
    { ok: true, request: newRequest },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}
