"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Check,
  X,
  CheckCircle2,
  AlertTriangle,
  Send,
  Loader2,
  Landmark,
  Copy,
  CheckCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  formatSAR,
  formatRelative,
  requestTypeLabel,
  requestStatusLabel,
} from "@/lib/demo-data";
import { cn } from "@/lib/utils";

const REJECT_REASONS = [
  { code: "missing_info", label: "بيانات ناقصة — يرجى استكمال معلومات الحوالة" },
  { code: "invalid_amount", label: "المبلغ غير مطابق — تحقق من المبلغ المحول" },
  { code: "duplicate", label: "حوالة مكررة — تأكد من عدم وجود حوالة سابقة" },
  { code: "suspicious", label: "اشتباه في المصدر — يرجى التواصل معنا" },
  { code: "kyc_pending", label: "التوثيق (KYC) غير مكتمل — يرجى إكمال التوثيق أولاً" },
  { code: "other", label: "أخرى — يرجى تحديد السبب" },
];

export function ApprovalDetail({ id }: { id: string }) {
  const router = useRouter();

  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Reject
  const [rejecting, setRejecting] = useState(false);
  const [rejectCode, setRejectCode] = useState<string>(REJECT_REASONS[0].code);
  const [rejectExtra, setRejectExtra] = useState("");

  // Execute
  const [executing, setExecuting] = useState(false);
  const [bankRef, setBankRef] = useState("");

  // Approve deposit modal
  const [approveOpen, setApproveOpen] = useState(false);
  const [platformUrl, setPlatformUrl] = useState("");
  const [bankAccountNumber, setBankAccountNumber] = useState("");

  // بيانات حساب الاستقبال للإيداع البنكي اليدوي
  const [receiverBankName, setReceiverBankName] = useState("");
  const [receiverAccountHolder, setReceiverAccountHolder] = useState("");
  const [receiverAccountNumber, setReceiverAccountNumber] = useState("");
  const [receiverIban, setReceiverIban] = useState("");
  const [receiverSwift, setReceiverSwift] = useState("");

  const [transferNote, setTransferNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  // معاينة إيصال الإيداع — قراءة فقط، دون تنفيذ أي حركة مالية.
  const [receiptPreviewUrl, setReceiptPreviewUrl] = useState("");
  const [receiptLoading, setReceiptLoading] = useState(false);
  const [receiptError, setReceiptError] = useState("");
  const [receiptRefresh, setReceiptRefresh] = useState(0);

  async function load() {
    setLoading(true);

    try {
      const res = await fetch(`/api/requests/${id}`, {
        cache: "no-store",
      });

      const d = await res.json();
      setData(d.error ? null : d);
    } catch {
      setData(null);
    }

    setLoading(false);
  }

  useEffect(() => {
    load();
  }, [id]);

  useEffect(() => {
    const receipt = data?.request?.receipt;

    if (receipt?.status !== "submitted") {
      setReceiptPreviewUrl("");
      setReceiptError("");
      setReceiptLoading(false);
      return;
    }

    let cancelled = false;

    async function loadReceiptPreview() {
      setReceiptLoading(true);
      setReceiptError("");

      try {
        const response = await fetch(
          `/api/requests/${encodeURIComponent(id)}/receipt`,
          { cache: "no-store" }
        );

        const result = await response.json();

        if (!response.ok || !result?.url) {
          throw new Error(result?.error || "تعذر تحميل رابط الإيصال.");
        }

        if (!cancelled) {
          setReceiptPreviewUrl(result.url);
        }
      } catch (error) {
        if (!cancelled) {
          setReceiptPreviewUrl("");
          setReceiptError(
            error instanceof Error
              ? error.message
              : "تعذر تحميل الإيصال."
          );
        }
      } finally {
        if (!cancelled) {
          setReceiptLoading(false);
        }
      }
    }

    void loadReceiptPreview();

    return () => {
      cancelled = true;
    };
  }, [
    id,
    data?.request?.receipt?.status,
    data?.request?.receipt?.uploadedAt,
    receiptRefresh,
  ]);

  async function action(kind: "approve" | "reject" | "execute", extra?: any) {
    setSubmitting(true);

    try {
      const res = await fetch("/api/requests/action", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        cache: "no-store",
        body: JSON.stringify({
          id,
          action: kind,
          ...extra,
        }),
      });

      const text = await res.text();

      let result: any = {};

      try {
        result = text ? JSON.parse(text) : {};
      } catch {
        // Keep the existing response handling.
      }

      if (!res.ok) {
        alert(result.error || `خطأ ${res.status}`);
        setSubmitting(false);
        return;
      }

      if (kind === "execute" || kind === "reject") {
        router.push("/app/approvals");
      } else {
        await load();
        setRejecting(false);
        setApproveOpen(false);
        setSubmitting(false);
      }
    } catch (e: any) {
      alert("حدث خطأ في الاتصال: " + (e?.message || "غير معروف"));
      setSubmitting(false);
    }
  }

  const requestDetails = data?.request?.details || {};

  const depositWalletAddress = String(
    requestDetails.destinationWalletAddress ||
      requestDetails.walletAddress ||
      ""
  ).trim();

  const depositIban = String(
    requestDetails.destinationIban ||
      requestDetails.iban ||
      ""
  ).trim();

  // Digital platform deposit
  const isPlatformDeposit =
    requestDetails.destinationType === "platform" ||
    Boolean(depositWalletAddress);

  // Manual bank deposit submitted by the investor
  const isManualBankDeposit =
    requestDetails.destinationType === "manual" &&
    requestDetails.destinationCategory === "bank";

  // Saved bank deposit or manual bank deposit
  const isBankDeposit =
    !isPlatformDeposit &&
    (requestDetails.destinationType === "bank" ||
      isManualBankDeposit ||
      Boolean(depositIban));

  function handleApproveClick() {
    if (!data) return;

    if (data.request.type === "deposit") {
      setPlatformUrl("");
      setBankAccountNumber("");

      setReceiverBankName("");
      setReceiverAccountHolder("");
      setReceiverAccountNumber("");
      setReceiverIban("");
      setReceiverSwift("");

      setTransferNote("");
      setApproveOpen(true);
    } else {
      action("approve");
    }
  }

  function submitDepositApproval() {
    if (isPlatformDeposit) {
      if (!platformUrl.trim()) {
        alert("يرجى إدخال رابط المنصة");
        return;
      }

      let parsedUrl: URL;

      try {
        parsedUrl = new URL(platformUrl.trim());
      } catch {
        alert("رابط المنصة غير صحيح");
        return;
      }

      if (
        parsedUrl.protocol !== "https:" &&
        parsedUrl.protocol !== "http:"
      ) {
        alert("رابط المنصة يجب أن يبدأ بـ https:// أو http://");
        return;
      }

      action("approve", {
        platformUrl: platformUrl.trim(),
        transferNote: transferNote.trim(),
      });

      return;
    }

    if (!isBankDeposit) {
      alert("تعذر تحديد نوع وجهة الإيداع من بيانات الطلب");
      return;
    }

    // الإيداع البنكي اليدوي: بيانات حساب الاستقبال إلزامية.
    if (isManualBankDeposit) {
      if (!receiverBankName.trim()) {
        alert("يرجى إدخال اسم البنك المستلم");
        return;
      }

      if (!receiverAccountHolder.trim()) {
        alert("يرجى إدخال اسم صاحب الحساب المستلم");
        return;
      }

      if (!receiverAccountNumber.trim()) {
        alert("يرجى إدخال رقم حساب الاستقبال");
        return;
      }

      action("approve", {
        receiverBankName: receiverBankName.trim(),
        receiverAccountHolder: receiverAccountHolder.trim(),
        receiverAccountNumber: receiverAccountNumber.trim(),
        receiverIban: receiverIban.trim(),
        receiverSwift: receiverSwift.trim(),
        transferNote: transferNote.trim(),
      });

      return;
    }

    // الحساب البنكي المحفوظ: نحافظ على السلوك السابق دون تغييره.
    action("approve", {
      bankAccountNumber: bankAccountNumber.trim(),
      transferNote: transferNote.trim(),
    });
  }

  function submitReject() {
    const baseReason =
      REJECT_REASONS.find((r) => r.code === rejectCode)?.label || "";

    const finalReason =
      rejectCode === "other"
        ? rejectExtra.trim()
        : rejectExtra.trim()
          ? `${baseReason} — ${rejectExtra.trim()}`
          : baseReason;

    if (!finalReason.trim()) {
      alert("يرجى إدخال سبب الرفض");
      return;
    }

    action("reject", {
      rejectionReason: finalReason,
    });
  }

  function copyText(text: string, field: string) {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 1500);
  }

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
        <p className="text-slate-600">الطلب غير موجود.</p>

        <Link
          href="/app/approvals"
          className="mt-4 inline-block text-sm text-blue-600 hover:underline"
        >
          ← العودة للموافقات
        </Link>
      </div>
    );
  }

  const { request, investor, auditTrail } = data;

  const balanceAfter =
    request.type === "withdraw" && request.amount
      ? (investor?.balance || 0) - request.amount
      : investor?.balance || 0;

  const willGoNegative = balanceAfter < 0;
  const isDeposit = request.type === "deposit";

  // Suspended investor guard
  const investorSuspended =
    String(investor?.status || "").toLowerCase() === "suspended";

  const depositInstructions = request.depositInstructions || {};

  const instructionBankName = String(
    depositInstructions.bankName ||
      depositInstructions.destinationName ||
      ""
  ).trim();

  const instructionAccountHolder = String(
    depositInstructions.destinationAccountHolder || ""
  ).trim();

  const instructionAccountNumber = String(
    depositInstructions.bankAccountNumber || ""
  ).trim();

  const instructionIban = String(
    depositInstructions.iban || ""
  ).trim();

  const instructionSwift = String(
    depositInstructions.swiftCode || ""
  ).trim();

  const instructionPlatformName = String(
    depositInstructions.destinationPlatformName ||
      depositInstructions.platformName ||
      requestDetails.destinationPlatformName ||
      requestDetails.destinationName ||
      ""
  ).trim();

  const instructionPlatformUrl = String(
    depositInstructions.platformUrl || ""
  ).trim();

  const instructionWalletAddress = String(
    depositInstructions.walletAddress ||
      depositInstructions.destinationWalletAddress ||
      requestDetails.destinationWalletAddress ||
      requestDetails.walletAddress ||
      ""
  ).trim();

  const instructionNetwork = String(
    depositInstructions.network ||
      requestDetails.network ||
      ""
  ).trim();

  const hasBankInstructions = Boolean(
    instructionBankName ||
      instructionAccountHolder ||
      instructionAccountNumber ||
      instructionIban ||
      instructionSwift
  );

  const hasPlatformInstructions = Boolean(
    instructionPlatformName ||
      instructionPlatformUrl ||
      instructionWalletAddress ||
      instructionNetwork
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-sm text-slate-500">
        <Link href="/app/approvals" className="hover:text-slate-900">
          الموافقات
        </Link>

        <ArrowRight className="h-3 w-3 rotate-180" />

        <span className="text-slate-900">{request.id}</span>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {/* Request summary */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">
                {requestTypeLabel[request.type as keyof typeof requestTypeLabel]}
              </p>

              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-xs",
                  request.status === "pending" && "bg-amber-50 text-amber-700",
                  request.status === "approved" && "bg-blue-50 text-blue-700",
                  request.status === "executed" && "bg-emerald-50 text-emerald-700",
                  request.status === "rejected" && "bg-red-50 text-red-700"
                )}
              >
                {requestStatusLabel[request.status as keyof typeof requestStatusLabel]}
              </span>
            </div>

            {request.amount && (
              <p className="mt-3 text-4xl font-extrabold text-slate-900">
                {formatSAR(request.amount)}
              </p>
            )}

            <p className="mt-2 text-xs text-slate-500">
              قُدّم {formatRelative(request.createdAt)} — {request.id}
            </p>

            {!request.details && request.note && (
              <p className="mt-4 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">
                «{request.note}»
              </p>
            )}
          </div>

          {/* Deposit and withdrawal details */}
          {request.details && typeof request.details === "object" && (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div
                className={`border-b px-6 py-5 ${
                  isDeposit
                    ? "border-blue-100 bg-gradient-to-l from-blue-50 to-white"
                    : "border-violet-100 bg-gradient-to-l from-violet-50 to-white"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                      isDeposit
                        ? "bg-blue-100 text-blue-700"
                        : "bg-violet-100 text-violet-700"
                    }`}
                  >
                    <Landmark className="h-5 w-5" />
                  </div>

                  <div>
                    <h3 className="font-bold text-slate-900">
                      {isDeposit
                        ? "بيانات وجهة الإيداع"
                        : "بيانات وجهة السحب"}
                    </h3>

                    <p className="mt-1 text-xs text-slate-500">
                      {isDeposit
                        ? "بيانات التحويل التي قدمها المستثمر للإيداع"
                        : "بيانات الحساب أو المحفظة المستلمة للسحب"}
                    </p>
                  </div>

                  <span
                    className={`mr-auto rounded-full px-3 py-1 text-xs font-semibold ${
                      isDeposit
                        ? "bg-blue-100 text-blue-700"
                        : "bg-violet-100 text-violet-700"
                    }`}
                  >
                    {isDeposit ? "إيداع" : "سحب"}
                  </span>
                </div>
              </div>

              <div className="grid gap-3 p-5 sm:grid-cols-2">
                {/* Manual bank sender information */}
                {isManualBankDeposit && (
                  <>
                    <div className="sm:col-span-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                      <p className="text-sm font-bold text-emerald-900">
                        بيانات بنك الإرسال من المستثمر
                      </p>

                      <p className="mt-1 text-xs text-emerald-700">
                        هذه بيانات البنك الذي أرسل منه المستثمر، وليست بيانات حساب الاستقبال.
                      </p>
                    </div>

                    <DetailItem
                      label="دولة بنك الإرسال"
                      value={String(
                        request.details.senderBankCountry || "غير محددة"
                      )}
                    />

                    <DetailItem
                      label="اسم بنك الإرسال"
                      value={String(
                        request.details.senderBankName || "غير محدد"
                      )}
                    />
                  </>
                )}

                {(request.details.destinationPlatformName ||
                  request.details.destinationName) && (
                  <div className="sm:col-span-2 rounded-2xl border border-blue-200 bg-gradient-to-l from-blue-50 via-white to-indigo-50 p-5 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold text-slate-500">
                          {isDeposit ? "وجهة الإيداع المستقبلة" : "وجهة التحويل"}
                        </p>

                        <p className="mt-2 text-xl font-extrabold text-slate-900">
                          {request.details.destinationType === "platform"
                            ? request.details.destinationPlatformName ||
                              request.details.destinationName
                            : request.details.destinationName}
                        </p>
                      </div>

                      <span
                        className={`rounded-full px-4 py-2 text-xs font-bold ${
                          request.details.destinationType === "platform"
                            ? "border border-violet-200 bg-violet-100 text-violet-700"
                            : "border border-emerald-200 bg-emerald-100 text-emerald-700"
                        }`}
                      >
                        {request.details.destinationType === "platform"
                          ? "منصة رقمية"
                          : request.details.destinationType === "bank"
                            ? "حساب بنكي"
                            : "وجهة التحويل"}
                      </span>
                    </div>
                  </div>
                )}

                {request.details.currency && (
                  <DetailItem
                    label="العملة"
                    value={String(request.details.currency)}
                  />
                )}

                {request.details.accountHolder && (
                  <DetailItem
                    label={isDeposit ? "اسم المرسل" : "اسم المستفيد"}
                    value={String(request.details.accountHolder)}
                  />
                )}

                {(request.details.destinationIban || request.details.iban) && (
                  <DetailItem
                    label="رقم IBAN"
                    value={String(
                      request.details.destinationIban || request.details.iban
                    )}
                    mono
                  />
                )}

                {(request.details.destinationWalletAddress ||
                  request.details.walletAddress) && (
                  <DetailItem
                    label="عنوان المحفظة"
                    value={String(
                      request.details.destinationWalletAddress ||
                        request.details.walletAddress
                    )}
                    mono
                  />
                )}

                {request.details.network && (
                  <DetailItem
                    label="شبكة التحويل"
                    value={String(request.details.network)}
                  />
                )}

                {request.details.amount && (
                  <DetailItem
                    label="المبلغ المطلوب"
                    value={String(request.details.amount)}
                  />
                )}

                {request.details.requestReference && (
                  <DetailItem
                    label="رقم الطلب المرجعي"
                    value={String(request.details.requestReference)}
                    mono
                  />
                )}

                {request.details.transferReference && (
                  <DetailItem
                    label="الرقم المرجعي للتحويل"
                    value={String(request.details.transferReference)}
                    mono
                  />
                )}
              </div>

              {request.details.note && (
                <div className="mx-5 mb-5 rounded-xl border border-slate-100 bg-slate-50 p-4">
                  <p className="mb-1 text-xs font-semibold text-slate-500">
                    ملاحظة المستثمر
                  </p>

                  <p className="whitespace-pre-wrap text-sm leading-6 text-slate-700">
                    {request.details.note}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Manager deposit instructions */}
          {isDeposit && request.depositInstructions && (
            <div className="overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-sm">
              <div className="flex items-center gap-3 border-b border-emerald-100 bg-gradient-to-l from-emerald-50 to-white px-6 py-5">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100">
                  <Landmark className="h-5 w-5 text-emerald-700" />
                </div>

                <div>
                  <h3 className="font-bold text-emerald-950">
                    {hasPlatformInstructions
                      ? "تعليمات المنصة الرقمية"
                      : "بيانات حساب الاستقبال البنكي"}
                  </h3>

                  <p className="mt-1 text-xs text-emerald-700">
                    بيانات التحويل التي أضافها المدير للمستثمر
                  </p>
                </div>
              </div>

              <p className="px-6 pt-4 text-xs leading-6 text-slate-500">
                هذه البيانات تظهر للمستثمر في صفحة "طلباتي" — يمكنه نسخها واستخدامها لإتمام التحويل.
              </p>

              <div className="space-y-2 px-5 pb-5 pt-3 text-sm">
                {hasPlatformInstructions ? (
                  <>
                    {instructionPlatformName && (
                      <BankRow
                        label="اسم المنصة"
                        value={instructionPlatformName}
                        copyKey="platform-name"
                        copiedField={copiedField}
                        onCopy={copyText}
                      />
                    )}

                    {instructionPlatformUrl && (
                      <BankRow
                        label="رابط المنصة"
                        value={instructionPlatformUrl}
                        copyKey="platform-url"
                        copiedField={copiedField}
                        onCopy={copyText}
                        mono
                      />
                    )}

                    {instructionWalletAddress && (
                      <BankRow
                        label="عنوان المحفظة"
                        value={instructionWalletAddress}
                        copyKey="platform-wallet"
                        copiedField={copiedField}
                        onCopy={copyText}
                        mono
                      />
                    )}

                    {instructionNetwork && (
                      <BankRow
                        label="شبكة التحويل"
                        value={instructionNetwork}
                        copyKey="platform-network"
                        copiedField={copiedField}
                        onCopy={copyText}
                      />
                    )}
                  </>
                ) : (
                  <>
                    {instructionBankName && (
                      <BankRow
                        label="البنك المستلم"
                        value={instructionBankName}
                        copyKey="bank"
                        copiedField={copiedField}
                        onCopy={copyText}
                      />
                    )}

                    {instructionAccountHolder && (
                      <BankRow
                        label="صاحب الحساب المستلم"
                        value={instructionAccountHolder}
                        copyKey="holder"
                        copiedField={copiedField}
                        onCopy={copyText}
                      />
                    )}

                    {instructionAccountNumber && (
                      <BankRow
                        label="رقم حساب الاستقبال"
                        value={instructionAccountNumber}
                        copyKey="account-number"
                        copiedField={copiedField}
                        onCopy={copyText}
                        mono
                      />
                    )}

                    {instructionIban && (
                      <BankRow
                        label="IBAN"
                        value={instructionIban}
                        copyKey="iban"
                        copiedField={copiedField}
                        onCopy={copyText}
                        mono
                      />
                    )}

                    {instructionSwift && (
                      <BankRow
                        label="SWIFT"
                        value={instructionSwift}
                        copyKey="swift"
                        copiedField={copiedField}
                        onCopy={copyText}
                        mono
                      />
                    )}

                    {!hasBankInstructions && (
                      <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-6 text-amber-800">
                        لا توجد بيانات حساب استقبال محفوظة في تعليمات الموافقة.
                      </p>
                    )}
                  </>
                )}

                {depositInstructions.transferNote && (
                  <div className="mt-3 rounded-lg border border-emerald-200 bg-white/70 p-3 text-xs text-emerald-800">
                    <span className="font-semibold">ملاحظة التحويل: </span>
                    {depositInstructions.transferNote}
                  </div>
                )}
              </div>
            </div>
          )}

          {request.type === "deposit" &&
            ["approved", "executed"].includes(request.status) && (
              <div className="mb-5 overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-slate-900">
                      إيصال التحويل
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      الإيصال المرفوع من المستثمر لمراجعة الحوالة.
                    </p>
                  </div>

                  {request.receipt?.status === "submitted" && (
                    <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                      تم رفع الإيصال
                    </span>
                  )}
                </div>

                {request.receipt?.status === "submitted" ? (
                  <div className="space-y-3">
                    {request.receipt.fileName && (
                      <p className="text-xs text-slate-500">
                        اسم الملف: {request.receipt.fileName}
                      </p>
                    )}

                    {receiptLoading && (
                      <p className="flex items-center gap-2 text-sm text-slate-500">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        جارٍ تحميل معاينة الإيصال...
                      </p>
                    )}

                    {receiptError && (
                      <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                        {receiptError}
                      </p>
                    )}

                    {receiptPreviewUrl && (
                      <div className="space-y-3">
                        <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                          <img
                            src={receiptPreviewUrl}
                            alt="صورة إيصال التحويل"
                            className="mx-auto max-h-[520px] w-full object-contain"
                          />
                        </div>

                        <a
                          href={receiptPreviewUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          فتح الإيصال في نافذة جديدة
                        </a>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => setReceiptRefresh((value) => value + 1)}
                      disabled={receiptLoading}
                      className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      تحديث رابط المعاينة
                    </button>
                  </div>
                ) : (
                  <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                    لم يرفع المستثمر إيصال التحويل حتى الآن.
                  </p>
                )}
              </div>
            )}

          {/* Financial verification */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="mb-4 border-b border-slate-100 pb-3 font-bold text-slate-900">
              التحقق المالي
            </h3>

            <div className="mt-3 space-y-2 text-sm">
              <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-4 py-3">
                <span className="text-sm text-slate-500">
                  رصيد المستثمر الحالي
                </span>

                <span className="font-bold text-slate-900">
                  {formatSAR(investor?.balance || 0)}
                </span>
              </div>

              {request.type === "withdraw" && request.amount && (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-white px-4 py-3">
                  <span className="text-sm text-slate-500">
                    الرصيد بعد السحب
                  </span>

                  <span
                    className={cn(
                      "font-medium",
                      willGoNegative ? "text-red-600" : "text-emerald-700"
                    )}
                  >
                    {formatSAR(balanceAfter)}
                  </span>
                </div>
              )}
            </div>

            {willGoNegative && (
              <p className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs leading-6 text-red-700">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                الرصيد لا يكفي لهذا السحب. تأكد قبل الموافقة.
              </p>
            )}
          </div>

          {/* Decision */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h3 className="font-semibold text-slate-900">القرار</h3>

            {investorSuspended && (
              <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />

                <div>
                  <p className="font-bold">المستثمر موقوف حاليًا</p>

                  <p className="mt-0.5">
                    لا يمكن تنفيذ الطلب. أعد تفعيل الحساب من صفحة المستثمر أولًا.
                  </p>
                </div>
              </div>
            )}

            {request.status === "pending" && !rejecting && (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <Button onClick={handleApproveClick} disabled={submitting}>
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Check className="h-4 w-4" />
                  )}
                  موافقة
                </Button>

                <Button
                  variant="danger"
                  onClick={() => setRejecting(true)}
                  disabled={submitting}
                >
                  <X className="h-4 w-4" />
                  رفض
                </Button>
              </div>
            )}

            {rejecting && (
              <div className="mt-4 space-y-3">
                <div>
                  <label className="text-sm font-medium text-slate-700">
                    سبب الرفض (إلزامي)
                  </label>

                  <select
                    value={rejectCode}
                    onChange={(e) => setRejectCode(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                  >
                    {REJECT_REASONS.map((r) => (
                      <option key={r.code} value={r.code}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-sm font-medium text-slate-700">
                    {rejectCode === "other"
                      ? "اذكر السبب بالتفصيل (إلزامي)"
                      : "ملاحظة إضافية (اختياري)"}
                  </label>

                  <textarea
                    rows={3}
                    value={rejectExtra}
                    onChange={(e) => setRejectExtra(e.target.value)}
                    placeholder={
                      rejectCode === "other"
                        ? "اكتب سبب الرفض..."
                        : "أضف تفاصيل إن لزم الأمر..."
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div className="flex gap-2">
                  <Button
                    variant="danger"
                    onClick={submitReject}
                    disabled={
                      submitting ||
                      (rejectCode === "other" && !rejectExtra.trim())
                    }
                  >
                    تأكيد الرفض
                  </Button>

                  <Button
                    variant="outline"
                    onClick={() => {
                      setRejecting(false);
                      setRejectExtra("");
                    }}
                    disabled={submitting}
                  >
                    إلغاء
                  </Button>
                </div>
              </div>
            )}

            {request.status === "approved" && !executing && (
              <div className="mt-4">
                <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
                  ✓ تمت الموافقة. بعد إتمام التحويل، اضغط [تأكيد التنفيذ].
                </p>

                <Button
                  className="mt-3 w-full"
                  onClick={() => setExecuting(true)}
                  disabled={submitting || investorSuspended}
                >
                  <Send className="h-4 w-4" />
                  تأكيد التنفيذ
                </Button>
              </div>
            )}

            {executing && (
              <div className="mt-4 space-y-3">
                <label className="text-sm font-medium text-slate-700">
                  رقم المرجع البنكي (اختياري)
                </label>

                <input
                  value={bankRef}
                  onChange={(e) => setBankRef(e.target.value)}
                  placeholder="REF-2026-..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />

                <div className="flex gap-2">
                  <Button
                    onClick={() => action("execute", { bankRef })}
                    disabled={submitting || investorSuspended}
                  >
                    تأكيد التنفيذ
                  </Button>

                  <Button
                    variant="outline"
                    onClick={() => setExecuting(false)}
                    disabled={submitting}
                  >
                    إلغاء
                  </Button>
                </div>
              </div>
            )}

            {request.status === "executed" && (
              <p className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm leading-6 text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                تم تنفيذ هذا الطلب. لا توجد إجراءات متاحة.
              </p>
            )}

            {request.status === "rejected" && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />

                  <div className="flex-1">
                    <p className="text-sm font-semibold text-red-900">
                      تم رفض هذا الطلب
                    </p>

                    <p className="mt-1 text-sm text-red-800">
                      <span className="font-medium">السبب: </span>
                      {request.rejectionReason || "لم يُذكر سبب"}
                    </p>

                    {request.decidedAt && (
                      <p className="mt-2 text-xs text-red-600">
                        {formatRelative(request.decidedAt)}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Investor and audit trail */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="font-semibold text-slate-900">المستثمر</h3>

            <div className="mt-3 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
                {investor?.name?.[0] || "?"}
              </div>

              <div>
                <p className="font-medium text-slate-900">
                  {investor?.name || "—"}
                </p>

                <p className="text-xs text-slate-500">
                  {investor?.email || "—"}
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">الرصيد</span>

                <span className="font-medium text-slate-900">
                  {formatSAR(investor?.balance || 0)}
                </span>
              </div>
            </div>

            {investor && (
              <Link
                href={`/app/investors/${investor.id}`}
                className="mt-3 inline-block text-xs text-blue-600 hover:underline"
              >
                عرض الملف الكامل ←
              </Link>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="font-semibold text-slate-900">سجل الطلب</h3>

            <ol className="mt-3 space-y-3 text-xs">
              <li className="flex gap-3">
                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-blue-600" />

                <div>
                  <p className="font-medium text-slate-900">أُنشئ</p>

                  <p className="text-slate-500">
                    {formatRelative(request.createdAt)}
                  </p>
                </div>
              </li>

              {(auditTrail || []).map((a: any) => (
                <li key={a.id} className="flex gap-3">
                  <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-emerald-600" />

                  <div>
                    <p className="font-medium text-slate-900">{a.action}</p>

                    <p className="text-slate-500">
                      {formatRelative(a.timestamp)}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>

      {/* Approve Deposit Modal */}
      {approveOpen && (
        <div
          dir="rtl"
          className="fixed inset-0 z-[9999] flex items-end justify-center bg-black/60 sm:items-center sm:p-4"
        >
          <div className="flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl">
            {/* Header ثابت */}
            <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 className="text-lg font-bold text-slate-900">
                الموافقة على طلب إيداع
              </h2>

              <button
                type="button"
                onClick={() => setApproveOpen(false)}
                className="rounded-lg p-1.5 hover:bg-slate-100"
                disabled={submitting}
                aria-label="إغلاق"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Body قابل للتمرير */}
            <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain p-5">
              <div className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                المستثمر: <strong>{investor?.name}</strong>
                {" · "}
                المبلغ: <strong>{formatSAR(request.amount)}</strong>
              </div>

              <div className="rounded-lg border border-slate-200 p-3 text-sm text-slate-700">
                <p>
                  نوع الوجهة:{" "}
                  <strong>
                    {isPlatformDeposit
                      ? "منصة / محفظة رقمية"
                      : isManualBankDeposit
                        ? "إيداع بنكي يدوي"
                        : isBankDeposit
                          ? "حساب بنكي"
                          : "غير محدد"}
                  </strong>
                </p>

                <p className="mt-1">
                  الوجهة:{" "}
                  <strong>
                    {isPlatformDeposit
                      ? requestDetails.destinationPlatformName ||
                        requestDetails.destinationName ||
                        "غير محدد"
                      : isManualBankDeposit
                        ? requestDetails.senderBankName || "غير محدد"
                        : requestDetails.destinationName || "غير محدد"}
                  </strong>
                </p>

                {isManualBankDeposit && (
                  <>
                    <p className="mt-1">
                      دولة البنك:{" "}
                      <strong>
                        {requestDetails.senderBankCountry || "غير محددة"}
                      </strong>
                    </p>

                    <p className="mt-1">
                      بنك الإرسال:{" "}
                      <strong>
                        {requestDetails.senderBankName || "غير محدد"}
                      </strong>
                    </p>
                  </>
                )}

                <p className="mt-1">
                  العملة:{" "}
                  <strong>{requestDetails.currency || "غير محددة"}</strong>
                </p>

                {requestDetails.amount && (
                  <p className="mt-1">
                    المبلغ الأصلي:{" "}
                    <strong>{requestDetails.amount}</strong>
                  </p>
                )}

                {requestDetails.requestReference && (
                  <p className="mt-1">
                    رقم الطلب المرجعي:{" "}
                    <strong>{requestDetails.requestReference}</strong>
                  </p>
                )}
              </div>

              <div className="space-y-4">
                {isPlatformDeposit ? (
                  <div>
                    <label className="text-sm font-medium text-slate-700">
                      رابط المنصة <span className="text-red-500">*</span>
                    </label>

                    <input
                      type="url"
                      value={platformUrl}
                      onChange={(e) => setPlatformUrl(e.target.value)}
                      placeholder="https://www.example.com"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-blue-500 focus:outline-none"
                      disabled={submitting}
                      dir="ltr"
                    />
                  </div>
                ) : isManualBankDeposit ? (
                  <>
                    <div className="rounded-xl border border-blue-200 bg-blue-50 p-3">
                      <p className="text-sm font-bold text-blue-900">
                        بيانات حساب الاستقبال البنكي
                      </p>

                      <p className="mt-1 text-xs leading-5 text-blue-800">
                        أدخل بيانات الحساب الذي سيستقبل تحويل المستثمر. هذه البيانات مستقلة عن بنك الإرسال الذي أدخله المستثمر.
                      </p>
                    </div>

                    <div>
                      <label className="text-sm font-medium text-slate-700">
                        اسم البنك المستلم{" "}
                        <span className="text-red-500">*</span>
                      </label>

                      <input
                        type="text"
                        value={receiverBankName}
                        onChange={(e) => setReceiverBankName(e.target.value)}
                        placeholder="أدخل اسم البنك المستلم"
                        maxLength={150}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                        disabled={submitting}
                      />
                    </div>

                    <div>
                      <label className="text-sm font-medium text-slate-700">
                        اسم صاحب الحساب المستلم{" "}
                        <span className="text-red-500">*</span>
                      </label>

                      <input
                        type="text"
                        value={receiverAccountHolder}
                        onChange={(e) =>
                          setReceiverAccountHolder(e.target.value)
                        }
                        placeholder="أدخل اسم صاحب الحساب"
                        maxLength={150}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                        disabled={submitting}
                      />
                    </div>

                    <div>
                      <label className="text-sm font-medium text-slate-700">
                        رقم حساب الاستقبال{" "}
                        <span className="text-red-500">*</span>
                      </label>

                      <input
                        type="text"
                        value={receiverAccountNumber}
                        onChange={(e) =>
                          setReceiverAccountNumber(e.target.value)
                        }
                        placeholder="أدخل رقم الحساب البنكي المستلم"
                        maxLength={120}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-blue-500 focus:outline-none"
                        disabled={submitting}
                        dir="ltr"
                      />
                    </div>

                    <div>
                      <label className="text-sm font-medium text-slate-700">
                        رقم IBAN{" "}
                        <span className="text-xs font-normal text-slate-400">
                          (اختياري)
                        </span>
                      </label>

                      <input
                        type="text"
                        value={receiverIban}
                        onChange={(e) => setReceiverIban(e.target.value)}
                        placeholder="أدخل رقم IBAN إن توفر"
                        maxLength={34}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm uppercase focus:border-blue-500 focus:outline-none"
                        disabled={submitting}
                        dir="ltr"
                      />
                    </div>

                    <div>
                      <label className="text-sm font-medium text-slate-700">
                        رمز SWIFT{" "}
                        <span className="text-xs font-normal text-slate-400">
                          (اختياري)
                        </span>
                      </label>

                      <input
                        type="text"
                        value={receiverSwift}
                        onChange={(e) => setReceiverSwift(e.target.value)}
                        placeholder="SWIFT / BIC"
                        maxLength={30}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm uppercase focus:border-blue-500 focus:outline-none"
                        disabled={submitting}
                        dir="ltr"
                      />
                    </div>
                  </>
                ) : isBankDeposit ? (
                  <div>
                    <label className="text-sm font-medium text-slate-700">
                      رقم حساب إضافي (اختياري)
                    </label>

                    <input
                      type="text"
                      value={bankAccountNumber}
                      onChange={(e) => setBankAccountNumber(e.target.value)}
                      placeholder="اتركه فارغاً لاستخدام رقم IBAN المحفوظ"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-blue-500 focus:outline-none"
                      disabled={submitting}
                      dir="ltr"
                    />
                  </div>
                ) : (
                  <p className="text-sm text-red-600">
                    تعذر تحديد نوع وجهة الإيداع. تحقق من بيانات الطلب.
                  </p>
                )}
              </div>

              <div>
                <label className="text-sm font-medium text-slate-700">
                  تعليمات إضافية للمستثمر (اختياري)
                </label>

                <textarea
                  rows={2}
                  value={transferNote}
                  onChange={(e) => setTransferNote(e.target.value)}
                  placeholder="تعليمات إضافية للتحويل"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                  disabled={submitting}
                  maxLength={200}
                />

                <p className="mt-1 text-xs text-slate-400">
                  {transferNote.length}/200
                </p>
              </div>
            </div>

            {/* Footer ثابت للأزرار */}
            <div className="flex shrink-0 justify-end gap-2 border-t border-slate-200 bg-white px-5 py-4">
              <Button
                variant="outline"
                onClick={() => setApproveOpen(false)}
                disabled={submitting}
              >
                إلغاء
              </Button>

              <Button
                onClick={submitDepositApproval}
                disabled={
                  submitting ||
                  (!isPlatformDeposit && !isBankDeposit) ||
                  (isPlatformDeposit && !platformUrl.trim()) ||
                  (isManualBankDeposit &&
                    (!receiverBankName.trim() ||
                      !receiverAccountHolder.trim() ||
                      !receiverAccountNumber.trim()))
                }
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Check className="h-4 w-4" />
                )}
                الموافقة وإرسال البيانات
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function BankRow({
  label,
  value,
  copyKey,
  copiedField,
  onCopy,
  mono,
}: {
  label: string;
  value: string;
  copyKey: string;
  copiedField: string | null;
  onCopy: (text: string, key: string) => void;
  mono?: boolean;
}) {
  const copied = copiedField === copyKey;

  return (
    <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-white/70 px-3 py-2">
      <span className="text-xs text-emerald-800">{label}</span>

      <div className="flex min-w-0 items-center gap-2">
        <span
          dir={mono ? "ltr" : undefined}
          className={cn(
            "break-all text-sm font-medium text-emerald-900",
            mono && "font-mono"
          )}
        >
          {value}
        </span>

        <button
          type="button"
          onClick={() => onCopy(value, copyKey)}
          className="shrink-0 rounded p-1 text-emerald-700 hover:bg-emerald-100"
          aria-label={`نسخ ${label}`}
          title={`نسخ ${label}`}
        >
          {copied ? (
            <CheckCheck className="h-3.5 w-3.5" />
          ) : (
            <Copy className="h-3.5 w-3.5" />
          )}
        </button>
      </div>
    </div>
  );
}

function DetailItem({
  label,
  value,
  mono,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-colors hover:border-slate-300">
      <p className="text-xs font-medium text-slate-500">{label}</p>

      <p
        dir={mono ? "ltr" : undefined}
        className={cn(
          "mt-2 break-all text-sm font-semibold leading-6 text-slate-900",
          mono && "text-left font-mono text-sm"
        )}
      >
        {value}
      </p>
    </div>
  );
}
