export const dynamic = "force-dynamic";
export const revalidate = 0;

import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { mutateDb } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";
import { appendFinancialTransaction } from "@/lib/financial-ledger";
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

class RequestActionError extends Error {
  constructor(
    message: string,
    public readonly status: number
  ) {
    super(message);
    this.name = "RequestActionError";
  }
}

function fail(message: string, status: number): never {
  throw new RequestActionError(message, status);
}

function isValidIban(value: string): boolean {
  const clean = value.replace(/\s+/g, "").toUpperCase();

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

function readText(value: unknown, maxLength = 500): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLength);
}

export async function POST(req: Request) {
  const user = await getSessionUser();

  if (!user) {
    return jsonError("Unauthorized", 401);
  }

  if (
    user.role !== "manager" ||
    !(await hasPermission(user, "requests", "access"))
  ) {
    return jsonError("Forbidden — manager only", 403);
  }

  const body = await req.json().catch(() => null);

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return jsonError("طلب غير صالح", 400);
  }

  const id = typeof body.id === "string" ? body.id.trim() : "";
  const action = typeof body.action === "string" ? body.action : "";

  if (!id || !["approve", "reject", "execute"].includes(action)) {
    return jsonError("بيانات غير مكتملة أو إجراء غير معروف", 400);
  }

  const requiredAction =
    action === "approve"
      ? "approve"
      : action === "reject"
        ? "reject"
        : "execute";

  if (!(await hasPermission(user, "requests", requiredAction))) {
    return jsonError("لا تملك صلاحية تنفيذ هذا الإجراء", 403);
  }

  const now = new Date().toISOString();
  const actor = user.name || user.email;

  try {
    let updatedRequest: any = null;

    await mutateDb(
      (db) => {
        // جميع القراءات والتحققات تتم داخل العملية الذرية.
        // وتُعاد عند إعادة المحاولة بعد تعارض متزامن.
        const request = (db.requests || []).find(
          (item: any) => item.id === id
        );

        if (!request) {
          fail("الطلب غير موجود", 404);
        }

        if (!["deposit", "withdraw"].includes(request.type)) {
          fail("نوع الطلب غير مدعوم", 400);
        }

        const investor = (db.investors || []).find(
          (item: any) => item.id === request.investorId
        );

        if (!investor) {
          fail("المستثمر المرتبط بالطلب غير موجود", 409);
        }

        if (action === "approve") {
          if (request.status !== "pending") {
            fail("لا يمكن الموافقة على طلب ليس قيد الانتظار", 409);
          }

          // إعادة التحقق من الرصيد والحجوزات داخل أحدث نسخة من البيانات.
          if (request.type === "withdraw") {
            const amountMinor = Math.round(Number(request.amount) * 100);

            const currentBalanceMinor = Math.round(
              Number(investor.balance ?? 0) * 100
            );

            if (
              !Number.isSafeInteger(amountMinor) ||
              amountMinor <= 0 ||
              !Number.isSafeInteger(currentBalanceMinor) ||
              currentBalanceMinor < 0
            ) {
              fail("مبلغ السحب أو رصيد المستثمر غير صالح", 409);
            }

            const otherApprovedMinor = (db.requests || [])
              .filter(
                (r: any) =>
                  r.id !== request.id &&
                  r.investorId === investor.id &&
                  r.type === "withdraw" &&
                  r.status === "approved"
              )
              .reduce(
                (sum: number, r: any) =>
                  sum + Math.round(Number(r.amount) * 100),
                0
              );

            if (!Number.isSafeInteger(otherApprovedMinor)) {
              fail("تعذر التحقق من حجوزات السحب الحالية", 409);
            }

            const availableMinor =
              currentBalanceMinor - otherApprovedMinor;

            if (amountMinor > availableMinor) {
              fail(
                "الرصيد المتاح انخفض بعد اعتماد طلبات أخرى. لا يمكن الموافقة — ارفض الطلب أو اطلب مبلغًا أقل.",
                409
              );
            }
          }

          if (request.type === "deposit") {
            const details = request.details || {};

            const isPlatform =
              details.destinationType === "platform";

            const isManualBank =
              details.destinationType === "manual" &&
              details.destinationCategory === "bank";

            const isSavedBank =
              details.destinationType === "bank";

            if (!isPlatform && !isManualBank && !isSavedBank) {
              fail(
                "تعذر تحديد نوع وجهة الإيداع من بيانات الطلب",
                400
              );
            }

            const instructions: Record<string, any> = {
              destinationType: isPlatform
                ? "platform"
                : isManualBank
                  ? "manual"
                  : "bank",

              destinationCategory: isPlatform
                ? "platform"
                : "bank",

              destinationName: String(
                details.destinationName || ""
              ).trim(),

              currency: String(details.currency || "")
                .trim()
                .toUpperCase(),

              amount: details.amount ?? request.amount,

              requestReference: String(
                details.requestReference || ""
              ).trim(),

              investorTransferReference: String(
                details.transferReference || ""
              ).trim(),

              investorNote: String(details.note || "").trim(),

              transferNote: readText(body.transferNote, 1000),

              approvedAt: now,
              approvedBy: actor,
            };

            if (isPlatform) {
              const cleanUrl = readText(body.platformUrl, 2000);

              let parsedUrl: URL;

              try {
                parsedUrl = new URL(cleanUrl);
              } catch {
                fail("يرجى إدخال رابط منصة صحيح", 400);
              }

              if (
                parsedUrl.protocol !== "https:" &&
                parsedUrl.protocol !== "http:"
              ) {
                fail(
                  "رابط المنصة يجب أن يبدأ بـ https:// أو http://",
                  400
                );
              }

              instructions.platformUrl = cleanUrl;

              instructions.walletAddress = String(
                details.destinationWalletAddress || ""
              );

              instructions.network = String(details.network || "");

              instructions.destinationPlatformName = String(
                details.destinationPlatformName || ""
              );
            } else if (isManualBank) {
              // بيانات بنك المستثمر المُرسِل — مستقلة عن بيانات الاستقبال.
              const senderBankCountry = String(
                details.senderBankCountry || ""
              ).trim();

              const senderBankName = String(
                details.senderBankName || ""
              ).trim();

              const accountHolder = String(
                details.accountHolder || ""
              ).trim();

              const currency = String(
                details.currency || ""
              )
                .trim()
                .toUpperCase();

              const originalAmount = Number(details.originalAmount);

              if (
                !senderBankCountry ||
                !senderBankName ||
                !accountHolder ||
                !currency ||
                !Number.isFinite(originalAmount) ||
                originalAmount <= 0
              ) {
                fail("بيانات الإيداع البنكي اليدوي غير مكتملة", 409);
              }

              // بيانات حساب الاستقبال التي يدخلها المدير عند الموافقة.
              const receiverBankName = readText(
                body.receiverBankName,
                150
              );

              const receiverAccountHolder = readText(
                body.receiverAccountHolder,
                150
              );

              const receiverAccountNumber = readText(
                body.receiverAccountNumber,
                120
              );

              const receiverIban = readText(
                body.receiverIban,
                34
              )
                .replace(/\s+/g, "")
                .toUpperCase();

              const receiverSwift = readText(
                body.receiverSwift,
                30
              ).toUpperCase();

              // الحقول الأساسية لحساب الاستقبال مطلوبة.
              if (
                !receiverBankName ||
                !receiverAccountHolder ||
                !receiverAccountNumber
              ) {
                fail(
                  "يرجى إدخال اسم البنك المستلم واسم صاحب الحساب ورقم الحساب",
                  400
                );
              }

              // IBAN اختياري، لكن إذا أُدخل يجب أن يكون صحيحاً.
              if (receiverIban && !isValidIban(receiverIban)) {
                fail("رقم IBAN لحساب الاستقبال غير صالح", 400);
              }

              // بيانات بنك المستثمر المُرسِل.
              instructions.senderBankCountry = senderBankCountry;
              instructions.senderBankName = senderBankName;
              instructions.accountHolder = accountHolder;
              instructions.originalAmount = originalAmount;

              // بيانات حساب الاستقبال التي تظهر للمستثمر.
              instructions.destinationName = receiverBankName;
              instructions.bankName = receiverBankName;
              instructions.destinationAccountHolder =
                receiverAccountHolder;

              instructions.bankAccountNumber =
                receiverAccountNumber;

              if (receiverIban) {
                instructions.iban = receiverIban;
              }

              if (receiverSwift) {
                instructions.swiftCode = receiverSwift;
              }

              instructions.currency = currency;

              instructions.investorTransferReference = String(
                details.transferReference || ""
              ).trim();

              instructions.investorNote = String(
                details.note || ""
              ).trim();
            } else {
              // حساب بنكي محفوظ لاستقبال الإيداع لدى الشركة.
              const iban = String(
                details.destinationIban || ""
              )
                .trim()
                .replace(/\s+/g, "")
                .toUpperCase();

              const bankName = String(
                details.destinationName || ""
              ).trim();

              const accountHolder = String(
                details.destinationAccountHolder || ""
              ).trim();

              if (
                !isValidIban(iban) ||
                !bankName ||
                !accountHolder
              ) {
                fail(
                  "بيانات الحساب البنكي المحفوظة مع الطلب غير مكتملة أو رقم IBAN غير صالح",
                  409
                );
              }

              instructions.destinationName = bankName;
              instructions.bankName = bankName;
              instructions.destinationAccountHolder = accountHolder;
              instructions.iban = iban;
              instructions.swiftCode = String(
                details.swiftCode || ""
              ).trim();

              // الحفاظ على الحقل القديم المستخدم في الواجهات الحالية.
              // رقم الحساب المرسل من المدير اختياري هنا، وإلا نستخدم IBAN.
              instructions.bankAccountNumber =
                readText(body.bankAccountNumber, 120) || iban;
            }

            request.depositInstructions = instructions;
          }

          request.status = "approved";

          const isWithdrawal = request.type === "withdraw";

          appendNotification(db, {
            sourceId: request.id,
            audience: "investor",
            investorId: investor.id,
            category: "financial",
            type: "status",
            event: "request-approved",
            title: isWithdrawal
              ? "تمت الموافقة على طلب السحب"
              : "تمت الموافقة على طلب الإيداع",
            description: `${request.amount} ر.س`,
            href: "/portal/requests",
            createdAt: now,
          });

          request.decidedAt = now;
          request.decidedBy = actor;
          request.decidedByEmail = user.email;

          db.auditLog = db.auditLog || [];

          db.auditLog.push({
            id: `AUD-${randomUUID()}`,
            timestamp: now,
            actor,
            actorEmail: user.email,
            actorRole: "manager",
            action: `موافقة على ${
              request.type === "withdraw" ? "سحب" : "إيداع"
            }`,
            entityId: request.id,
            entityName: investor.name || "—",
            details: `${request.amount} ر.س`,
          });
        } else if (action === "reject") {
          if (request.status !== "pending") {
            fail("لا يمكن رفض طلب ليس قيد الانتظار", 409);
          }

          const rejectionReason =
            typeof body.rejectionReason === "string"
              ? body.rejectionReason.trim().slice(0, 1000)
              : "";

          if (!rejectionReason) {
            fail("سبب الرفض مطلوب", 400);
          }

          request.status = "rejected";

          const isWithdrawal = request.type === "withdraw";

          appendNotification(db, {
            sourceId: request.id,
            audience: "investor",
            investorId: investor.id,
            category: "financial",
            type: "status",
            event: "request-rejected",
            title: isWithdrawal
              ? "تم رفض طلب السحب"
              : "تم رفض طلب الإيداع",
            description: rejectionReason,
            href: "/portal/requests",
            createdAt: now,
          });

          request.decidedAt = now;
          request.decidedBy = actor;
          request.decidedByEmail = user.email;
          request.rejectionReason = rejectionReason;

          db.auditLog = db.auditLog || [];

          db.auditLog.push({
            id: `AUD-${randomUUID()}`,
            timestamp: now,
            actor,
            actorEmail: user.email,
            actorRole: "manager",
            action: `رفض ${
              request.type === "withdraw" ? "سحب" : "إيداع"
            }`,
            entityId: request.id,
            entityName: investor.name || "—",
            details: rejectionReason,
          });
        } else {
          // execute
          if (request.status !== "approved") {
            fail(
              "لا يمكن تنفيذ طلب لم تتم الموافقة عليه أو سبق تنفيذه",
              409
            );
          }

          // منع التنفيذ إذا تم إيقاف المستثمر بعد الموافقة.
          if (
            String(investor.status || "").toLowerCase() ===
            "suspended"
          ) {
            fail(
              "لا يمكن تنفيذ طلب لمستثمر موقوف. أعد تفعيل الحساب أولاً أو ارفض الطلب.",
              409
            );
          }

          const amount = Number(request.amount);

          if (!Number.isFinite(amount) || amount <= 0) {
            fail(
              "مبلغ الطلب غير صالح؛ لم يتم تعديل الرصيد",
              409
            );
          }

          const currentBalance = Number(investor.balance ?? 0);
          const amountMinor = Math.round(amount * 100);
          const balanceMinor = Math.round(currentBalance * 100);

          if (
            !Number.isSafeInteger(amountMinor) ||
            amountMinor <= 0 ||
            Math.abs(amount * 100 - amountMinor) > 0.000001 ||
            !Number.isSafeInteger(balanceMinor) ||
            balanceMinor < 0 ||
            Math.abs(currentBalance * 100 - balanceMinor) >
              0.000001
          ) {
            fail(
              "المبلغ أو الرصيد لا يطابق الدقة المالية المعتمدة",
              409
            );
          }

          let nextBalanceMinor: number;

          if (request.type === "withdraw") {
            if (balanceMinor < amountMinor) {
              fail("رصيد المستثمر غير كافٍ لتنفيذ السحب", 409);
            }

            nextBalanceMinor = balanceMinor - amountMinor;
          } else {
            nextBalanceMinor = balanceMinor + amountMinor;

            if (!Number.isSafeInteger(nextBalanceMinor)) {
              fail(
                "الرصيد الناتج يتجاوز النطاق المالي الآمن",
                409
              );
            }
          }

          const balanceAfter = nextBalanceMinor / 100;

          // source + sourceId يمنعان تسجيل الحركة المالية للطلب نفسه
          // أكثر من مرة وفق قواعد دفتر الحركات المالية.
          try {
            appendFinancialTransaction(db, {
              investorId: investor.id,
              type: request.type,
              amount: amountMinor / 100,
              currency: "SAR",
              balanceBefore: balanceMinor / 100,
              balanceAfter,
              source: "request",
              sourceId: String(request.id),
              actorEmail: user.email,
              description: `${
                request.type === "deposit"
                  ? "تنفيذ إيداع"
                  : "تنفيذ سحب"
              } — ${request.id}`,
            });
          } catch (error) {
            console.error(
              "[requests/action] Ledger validation failed:",
              error
            );

            fail(
              "تعذر تسجيل الحركة المالية أو أنها مسجلة مسبقاً. لم يتم تعديل الرصيد.",
              409
            );
          }

          investor.balance = balanceAfter;
          investor.lastActivity = "الآن";

          request.status = "executed";

          const isWithdrawal = request.type === "withdraw";

          appendNotification(db, {
            sourceId: request.id,
            audience: "investor",
            investorId: investor.id,
            category: "financial",
            type: "status",
            event: "request-executed",
            title: isWithdrawal
              ? "تم تنفيذ طلب السحب"
              : "تم تنفيذ طلب الإيداع",
            description: `${request.amount} ر.س`,
            href: "/portal/transactions",
            createdAt: now,
          });

          request.executedAt = now;
          request.executedBy = actor;
          request.executedByEmail = user.email;

          request.bankRef =
            typeof body.bankRef === "string"
              ? body.bankRef.trim().slice(0, 120)
              : "";

          db.auditLog = db.auditLog || [];

          db.auditLog.push({
            id: `AUD-${randomUUID()}`,
            timestamp: now,
            actor,
            actorEmail: user.email,
            actorRole: "manager",
            action: `تنفيذ ${
              request.type === "withdraw" ? "سحب" : "إيداع"
            }`,
            entityId: request.id,
            entityName: investor.name || "—",
            details: `${amount} ر.س${
              request.bankRef
                ? ` — مرجع: ${request.bankRef}`
                : ""
            }`,
          });
        }

        updatedRequest = { ...request };
      },
      {
        attempts: 8,
        baseDelayMs: 60,
      }
    );

    if (!updatedRequest) {
      return jsonError(
        "لم يتم إرجاع حالة الطلب بعد الحفظ",
        503
      );
    }

    return NextResponse.json(
      { ok: true, request: updatedRequest },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch (error) {
    if (error instanceof RequestActionError) {
      return jsonError(error.message, error.status);
    }

    console.error(
      "[requests/action] Atomic database mutation failed:",
      error
    );

    const isConflict =
      error instanceof Error &&
      /conflict|changed after it was read/i.test(error.message);

    return jsonError(
      isConflict
        ? "تعذر إتمام العملية بسبب تحديثات متزامنة. أعد تحميل الصفحة وتحقق من حالة الطلب قبل إعادة المحاولة."
        : "فشل حفظ الإجراء. لم يتم تأكيد العملية.",
      isConflict ? 409 : 503
    );
  }
}