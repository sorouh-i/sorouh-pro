"use client";
import { useState, useRef, useEffect } from "react";
import { usePathname } from "next/navigation";
import { useCurrency } from "@/lib/currency-context";
import { Bot, X, Send, Loader2, Sparkles, Trash2, Copy, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { usePreferences } from "@/lib/preferences-context";
import { getEnglishAssistantResponse } from "@/lib/assistant/responses-en";

type Message = { role: "user" | "ai"; text: string; time?: number };

type UserContext = {
  role: "investor" | "manager";
  name: string;
  balance: number;
  capital: number;
  totalProfits: number;
  kycStatus: string;
  page: string;
  pendingCount: number;
  lastRequestType: string | null;
  lastRequestStatus: string | null;
  managerCounts?: { pendingRequests: number; pendingInvestors: number; pendingKyc: number; activeInvestors: number; unreadMessages: number };
  platformLocalTime?: string;
  serverTime?: string;
  pageSections?: { title: string; path: string; description: string }[];
  pageCatalogEnglish?: { role: "investor" | "manager"; path: string; title: string; summary: string; content: string[]; actions: { label: string; purpose: string; effect: string; kind?: string }[]; related: string[]; cautions?: string[] }[];
  pageSectionsEnglish?: { title: string; path: string; description: string }[];
  pageCatalog?: { role: "investor" | "manager"; path: string; title: string; summary: string; content: string[]; actions: { label: string; purpose: string; effect: string; kind?: string }[]; related: string[]; cautions?: string[] }[];
  sharedControls?: { label: string; purpose: string; effect: string; kind?: string }[];
  sharedControlsEnglish?: { label: string; purpose: string; effect: string; kind?: string }[];
  contextStatus?: "live" | "unavailable";
  chatScope?: string;
};

function kycLabel(status: string, language: "ar" | "en" = "ar"): string {
  if (language === "en") {
    if (status === "verified") return "✅ Verified";
    if (status === "pending") return "⏳ Under review";
    if (status === "rejected") return "❌ Rejected — upload the documents again";
    return "⚠️ Not verified — upload identity documents";
  }
  if (status === "verified") return "✅ موثق";
  if (status === "pending") return "⏳ قيد المراجعة";
  if (status === "rejected") return "❌ مرفوض — أعد رفع الوثائق";
  return "⚠️ غير موثق — ارفع وثائق الهوية";
}

function pageTip(page: string, language: "ar" | "en" = "ar"): string {
  if (!page) return "";
  if (language === "en") {
    if (page.includes("/portal/withdraw")) return "\n\n💡 You are on the **Withdrawal** page — check your KYC status and make sure the destination address/IBAN is correct.";
    if (page.includes("/portal/deposit")) return "\n\n💡 You are on the **Deposit** page — choose the bank or currency and follow the displayed instructions.";
    if (page.includes("/portal/portfolio")) return "\n\n💡 You are viewing **My Portfolio** — you can download a PDF statement.";
    if (page.includes("/portal/dashboard")) return "\n\n💡 You are on the **Dashboard** — review performance and quick actions.";
    if (page.includes("/portal/requests")) return "\n\n💡 You are on **Transactions** — track or cancel your requests when the available status permits.";
    if (page.includes("/portal/profile")) return "\n\n💡 You are on your **Profile** — update your details and security settings.";
    if (page.includes("/portal/messages")) return "\n\n💡 You are on **Messages** — contact Support.";
    if (page.includes("/portal/calculator")) return "\n\n💡 You are using the **Return Calculator** — its scenarios are estimates, not guaranteed future returns.";
    if (page.includes("/portal/notifications")) return "\n\n💡 You are on **Notifications** — open an alert to view its destination, or mark it as read.";
    if (page.includes("/portal/documents")) return "\n\n💡 You are on **Documents** — view files shared with your account.";
    if (page.includes("/portal/distributions")) return "\n\n💡 You are on **Distributions** — review the distribution history recorded for your account.";
    if (page.includes("/portal/pending")) return "\n\n💡 You are on **Pending Requests** — review request statuses and the actions available for each request.";
    if (page.includes("/app/dashboard")) return "\n\n💡 You are on the **Manager Dashboard** — review request, investor, and alert summaries.";
    if (page.includes("/app/approvals")) return "\n\n💡 You are on **Approvals** — open a request to review its details and take the action permitted by its status.";
    if (page.includes("/app/investors")) return "\n\n💡 You are on **Investor Management** — find an investor and open their profile to review the available details.";
    if (page.includes("/app/kyc")) return "\n\n💡 You are on **KYC Review** — inspect documents before approving or rejecting them, and provide a reason when required.";
    if (page.includes("/app/profits")) return "\n\n💡 You are on **Profits** — review profit entries before recording or approving a distribution.";
    if (page.includes("/app/bank-accounts")) return "\n\n💡 You are on **Company Bank Accounts** — verify account details and status before use.";
    if (page.includes("/app/documents")) return "\n\n💡 You are on **Documents** — manage files and their investor-sharing permissions.";
    if (page.includes("/app/messages")) return "\n\n💡 You are on **Messages** — review investor conversations and unread replies.";
    if (page.includes("/app/reports")) return "\n\n💡 You are on **Reports** — choose an available report and review its data range before exporting.";
    if (page.includes("/app/transactions")) return "\n\n💡 You are on **Financial Transactions** — review the transaction details, source, and record.";
    if (page.includes("/app/audit-log")) return "\n\n💡 You are on the **Audit Log** — review who performed an action, when it happened, and which entity was affected.";
    if (page.includes("/app/settings")) return "\n\n💡 You are on **Manager Settings** — update available preferences and confirm that a save-success notification appears.";
    return "";
  }
  if (page.includes("/portal/withdraw")) return "\n\n💡 أنت في **صفحة السحب** — تأكد من KYC + عنوان/آيبان صحيح.";
  if (page.includes("/portal/deposit")) return "\n\n💡 أنت في **صفحة الإيداع** — اختر البنك/العملة واتبع التعليمات.";
  if (page.includes("/portal/portfolio")) return "\n\n💡 أنت في **محفظتك** — يمكنك تحميل كشف PDF.";
  if (page.includes("/portal/dashboard")) return "\n\n💡 أنت في **لوحة التحكم** — راجع الأداء والإجراءات السريعة.";
  if (page.includes("/portal/requests")) return "\n\n💡 أنت في **صفحة العمليات** — تابع أو ألغِ طلباتك.";
  if (page.includes("/portal/profile")) return "\n\n💡 أنت في **صفحتك الشخصية** — حدّث بياناتك وأمانك.";
  if (page.includes("/portal/messages")) return "\n\n💡 أنت في **صفحة الرسائل** — تواصل مع الدعم.";
  if (page.includes("/portal/calculator")) return "\n\n💡 أنت في **حاسبة العائد** — جرّب سيناريوهات تقديرية، وليست ضماناً لعائد مستقبلي.";
  if (page.includes("/portal/notifications")) return "\n\n💡 أنت في **الإشعارات** — افتح التنبيه لعرض وجهته، ويمكنك تحديد التنبيهات كمقروءة.";
  if (page.includes("/portal/documents")) return "\n\n💡 أنت في **المستندات** — اعرض الملفات التي تمت مشاركتها مع حسابك.";
  if (page.includes("/portal/distributions")) return "\n\n💡 أنت في **التوزيعات** — راجع سجل التوزيعات المسجل في حسابك.";
  if (page.includes("/portal/pending")) return "\n\n💡 أنت في **الطلبات قيد المعالجة** — راجع حالة الطلبات والإجراءات المتاحة لكل طلب.";
  if (page.includes("/app/dashboard")) return "\n\n💡 أنت في **لوحة المدير** — راجع ملخص الطلبات والمستثمرين والتنبيهات.";
  if (page.includes("/app/approvals")) return "\n\n💡 أنت في **الموافقات** — افتح الطلب لمراجعة تفاصيله واتخاذ الإجراء المتاح حسب حالته.";
  if (page.includes("/app/investors")) return "\n\n💡 أنت في **إدارة المستثمرين** — ابحث عن المستثمر وافتح ملفه لمراجعة بياناته.";
  if (page.includes("/app/kyc")) return "\n\n💡 أنت في **مراجعة KYC** — افحص الوثائق قبل اعتمادها أو رفضها مع توضيح السبب.";
  if (page.includes("/app/profits")) return "\n\n💡 أنت في **الأرباح** — راجع قيود الأرباح قبل تسجيل أو اعتماد أي توزيع.";
  if (page.includes("/app/bank-accounts")) return "\n\n💡 أنت في **الحسابات البنكية للشركة** — راجع بيانات الحساب وحالته قبل استخدامها.";
  if (page.includes("/app/documents")) return "\n\n💡 أنت في **المستندات** — أدر الملفات وصلاحيات مشاركتها مع المستثمرين.";
  if (page.includes("/app/messages")) return "\n\n💡 أنت في **الرسائل** — تابع محادثات المستثمرين والردود غير المقروءة.";
  if (page.includes("/app/reports")) return "\n\n💡 أنت في **التقارير** — اختر التقرير المتاح وراجع نطاق البيانات قبل التصدير.";
  if (page.includes("/app/transactions")) return "\n\n💡 أنت في **الحركات المالية** — راجع تفاصيل الحركة ومصدرها وسجلها.";
  if (page.includes("/app/audit-log")) return "\n\n💡 أنت في **سجل التدقيق** — راجع من نفّذ الإجراء ومتى وما هو الكيان المتأثر.";
  if (page.includes("/app/settings")) return "\n\n💡 أنت في **إعدادات المدير** — غيّر التفضيلات المتاحة وتأكد من ظهور إشعار نجاح الحفظ.";
  return "";
}

function buildDynamicResponseEnglish(
  key: string,
  ctx: UserContext,
  money: (n: number) => string
): string {
  const tip = pageTip(ctx.page, "en");
  if (ctx.contextStatus === "unavailable" && key !== "pagehelp" && key !== "platformTime") {
    return "I can explain platform pages and controls, but live account data could not be loaded. I cannot confirm your balance or request statuses until the database connection is restored.";
  }
  if (key === "managerOverview" && ctx.role === "manager" && ctx.managerCounts) {
    const c = ctx.managerCounts;
    return `📊 **Platform Overview, ${ctx.name}:**\n\n• Requests awaiting review: **${c.pendingRequests}**\n• New investor applications: **${c.pendingInvestors}**\n• Pending KYC documents: **${c.pendingKyc}**\n• Active investors: **${c.activeInvestors}**\n• Unread investor messages: **${c.unreadMessages}**\n\nThese counts come from platform data when the context was loaded; they are not continuously refreshed in real time.${tip}`;
  }
  if (key === "managerPending" && ctx.role === "manager" && ctx.managerCounts) {
    const c = ctx.managerCounts;
    return `⏳ **Items Requiring Your Review:**\n\n• Pending financial requests: **${c.pendingRequests}** — open Approvals.\n• Investor registrations: **${c.pendingInvestors}** — open Investors.\n• Pending identity documents: **${c.pendingKyc}** — open KYC Review.\n\nThe assistant does not make decisions automatically.${tip}`;
  }
  if (key === "platformTime") {
    return `🕒 **Platform Time:** ${ctx.platformLocalTime || "Time unavailable"}\n\nDisplay time zone: Asia/Aden (Yemen). Time is stored internally in UTC and displayed locally.`;
  }
  if (key === "balance" && ctx.role === "manager") {
    return `ℹ️ A manager account does not have a personal investor portfolio on this screen. To view a specific investor's balance, open **Investor Management** and then that investor's profile. Do not share their information beyond your permissions.${tip}`;
  }
  if (key === "balance") {
    return `💼 **Your Current Balance, ${ctx.name}:**\n\n• **Net Asset Value (NAV):** ${money(ctx.balance)}\n• **Invested Capital:** ${money(ctx.capital)}\n• **KYC Status:** ${kycLabel(ctx.kycStatus, "en")}${ctx.pendingCount > 0 ? `\n• **Pending Requests:** ${ctx.pendingCount}` : ""}\n\n📊 For details, open **Portfolio**.${tip}`;
  }
  if (key === "kyc" && ctx.role === "manager") {
    return `🛡️ To review investor documents, open **KYC** and select the relevant document. The assistant does not approve or reject documents on behalf of the manager.${tip}`;
  }
  if (key === "kyc") {
    const detail = ctx.kycStatus === "verified"
      ? "✅ Your account is verified. Withdrawal eligibility remains subject to account terms and request review."
      : ctx.kycStatus === "pending"
      ? "⏳ Your documents are under review. No confirmed completion time is shown here; check the status in your Profile."
      : ctx.kycStatus === "rejected"
      ? "❌ Your documents were rejected. Open Account → KYC to review the reason and upload them again."
      : "⚠️ You have not uploaded your documents. Open Account → KYC and upload an identity document.";
    return `🛡️ **Verification Status, ${ctx.name}:**\n\n${kycLabel(ctx.kycStatus, "en")}\n\n${detail}${tip}`;
  }
  if (key === "pending" && ctx.role === "manager") return buildDynamicResponseEnglish("managerPending", ctx, money);
  if (key === "pending") return ctx.pendingCount > 0
    ? `⏳ You have **${ctx.pendingCount}** request(s) pending review.\n\nTo follow up, open **Transactions → Pending**.${tip}`
    : `✅ You have no pending requests at the moment.${tip}`;
  if (key === "lastrequest" && ctx.role === "manager") {
    return `To view a specific investor's request, open **Approvals** and search for it. I do not mix individual investors' requests into a manager's personal activity record.${tip}`;
  }
  if (key === "lastrequest") {
    if (!ctx.lastRequestType) return `📭 You have not submitted a request yet.${tip}`;
    const typeLabel = ctx.lastRequestType === "withdraw" ? "Withdrawal" : ctx.lastRequestType === "deposit" ? "Deposit" : ctx.lastRequestType;
    const statusLabel = ctx.lastRequestStatus === "pending" ? "⏳ Under review" : ctx.lastRequestStatus === "approved" ? "✅ Approved" : ctx.lastRequestStatus === "executed" ? "🎉 Executed" : ctx.lastRequestStatus === "rejected" ? "❌ Rejected" : ctx.lastRequestStatus || "—";
    return `📋 **Your Latest Request:**\n• Type: ${typeLabel}\n• Status: ${statusLabel}\n\n📊 For details, open **Transactions**.${tip}`;
  }
  if (key === "pagehelp") {
    const section = (ctx.pageSectionsEnglish || ctx.pageSections)?.find((item) => ctx.page.startsWith(item.path));
    if (section) return `📍 **${section.title}:** ${section.description}${tip}`;
    return tip ? tip.trim() : "You are on the main platform page. Use the navigation menu to open the sections available to your account.";
  }
  return "";
}

function buildDynamicResponse(
  key: string,
  ctx: UserContext,
  money: (n: number) => string,
  language: "ar" | "en" = "ar"
): string {
  if (language === "en") return buildDynamicResponseEnglish(key, ctx, money);
  const tip = pageTip(ctx.page, language);
  if (ctx.contextStatus === "unavailable" && key !== "pagehelp" && key !== "platformTime") {
    return "يمكنني شرح صفحات المنصة وأزرارها، لكن تعذر تحميل بيانات الحساب الحية الآن. لا أستطيع تأكيد رصيدك أو حالة طلباتك حتى يعود اتصال قاعدة البيانات.";
  }

  if (key === "managerOverview" && ctx.role === "manager" && ctx.managerCounts) {
    const c = ctx.managerCounts;
    return `📊 **ملخص المنصة، ${ctx.name}:**\n\n• طلبات بانتظار المراجعة: **${c.pendingRequests}**\n• طلبات انضمام جديدة: **${c.pendingInvestors}**\n• وثائق KYC معلقة: **${c.pendingKyc}**\n• المستثمرون النشطون: **${c.activeInvestors}**\n• رسائل المستثمرين غير المقروءة: **${c.unreadMessages}**\n\nهذه أعداد مباشرة من بيانات المنصة وقت تحميل السياق، وليست تحديثاً لحظياً مستمراً.${tip}`;
  }
  if (key === "managerPending" && ctx.role === "manager" && ctx.managerCounts) {
    const c = ctx.managerCounts;
    return `⏳ **العناصر التي تحتاج مراجعتك:**\n\n• طلبات مالية معلقة: **${c.pendingRequests}** — افتح الموافقات.\n• تسجيلات مستثمرين: **${c.pendingInvestors}** — افتح المستثمرين.\n• وثائق هوية معلقة: **${c.pendingKyc}** — افتح مراجعة KYC.\n\nلا يتم اتخاذ أي قرار تلقائياً من المساعد.${tip}`;
  }
  if (key === "platformTime") {
    return `🕒 **وقت المنصة:** ${ctx.platformLocalTime || "وقت غير متاح"}\n\nالمنطقة الزمنية المعتمدة للعرض: Asia/Aden (اليمن). الوقت محفوظ داخلياً بتوقيت UTC ثم يُعرض محلياً.`;
  }

  if (key === "balance" && ctx.role === "manager") {
    return `ℹ️ حساب المدير لا يملك محفظة مستثمر شخصية في هذه الشاشة. لعرض رصيد مستثمر محدد، افتح **إدارة المستثمرين** ثم ملف المستثمر، ولا تشارك بياناته خارج صلاحياتك.${tip}`;
  }
  if (key === "balance") {
    return `💼 **رصيدك الحالي، ${ctx.name}:**\n\n• **إجمالي الأصول (NAV)**: ${money(ctx.balance)}\n• **رأس المال المستثمر**: ${money(ctx.capital)}\n• **حالة KYC**: ${kycLabel(ctx.kycStatus, language)}${ctx.pendingCount > 0 ? `\n• **طلبات معلقة**: ${ctx.pendingCount}` : ""}\n\n📊 للتفاصيل: صفحة 'المحفظة'.${tip}`;
  }
  if (key === "kyc" && ctx.role === "manager") {
    return `🛡️ لمراجعة وثائق المستثمرين، افتح قسم **KYC** واختر الوثيقة المطلوبة. المساعد لا يعتمد الوثائق ولا يرفضها نيابة عن المدير.${tip}`;
  }
  if (key === "kyc") {
    const detail = ctx.kycStatus === "verified"
      ? "✅ حسابك موثق. تبقى أهلية السحب خاضعة لشروط الحساب ومراجعة الطلب."
      : ctx.kycStatus === "pending"
      ? "⏳ وثائقك تحت المراجعة. لا يوجد موعد إنجاز مؤكد ظاهر هنا؛ تابع الحالة من الملف الشخصي."
      : ctx.kycStatus === "rejected"
      ? "❌ رُفضت وثائقك — راجع 'الحساب → KYC' لسبب الرفض وأعد الرفع."
      : "⚠️ لم ترفع وثائقك — اذهب لـ 'الحساب → KYC' وارفع صورة هويتك.";
    return `🛡️ **حالة التوثيق، ${ctx.name}:**\n\n${kycLabel(ctx.kycStatus, language)}\n\n${detail}${tip}`;
  }
  if (key === "pending" && ctx.role === "manager") {
    return buildDynamicResponse("managerPending", ctx, money, language);
  }
  if (key === "pending") {
    return ctx.pendingCount > 0
      ? `⏳ لديك **${ctx.pendingCount}** طلب معلق قيد المراجعة.\n\nللمتابعة: صفحة 'العمليات' → تبويب 'معلقة'.${tip}`
      : `✅ لا توجد طلبات معلقة حالياً.${tip}`;
  }
  if (key === "lastrequest" && ctx.role === "manager") {
    return `لعرض طلب مستثمر محدد، افتح **الموافقات** وابحث عن الطلب. لا أخلط طلبات المستثمرين في سجل شخصي للمدير.${tip}`;
  }
  if (key === "lastrequest") {
    if (!ctx.lastRequestType) return `📭 لم تقم بأي طلب حتى الآن.${tip}`;
    const typeLabel = ctx.lastRequestType === "withdraw" ? "سحب" : ctx.lastRequestType === "deposit" ? "إيداع" : ctx.lastRequestType;
    const statusLabel = ctx.lastRequestStatus === "pending" ? "⏳ قيد المراجعة" : ctx.lastRequestStatus === "approved" ? "✅ معتمد" : ctx.lastRequestStatus === "executed" ? "🎉 منفذ" : ctx.lastRequestStatus === "rejected" ? "❌ مرفوض" : ctx.lastRequestStatus || "—";
    return `📋 **آخر طلب لك:**\n• النوع: ${typeLabel}\n• الحالة: ${statusLabel}\n\n📊 للتفاصيل: صفحة 'العمليات'.${tip}`;
  }
  if (key === "pagehelp") {
    const section = ctx.pageSections?.find((item) => ctx.page.startsWith(item.path));
    if (section) return `📍 **${section.title}:** ${section.description}${tip}`;
    return tip ? tip.trim() : "أنت في المنصة الرئيسية. يمكنك التنقل من قائمة الأقسام المتاحة لحسابك.";
  }
  return "";
}


function normalizeEnglishAssistantQuestion(value: string): string {
  const aliases: Array<[RegExp, string]> = [
    [/\b(withdraw|withdrawal|cash out)\b/gi, "سحب"],
    [/\b(deposit|add funds|fund account)\b/gi, "إيداع"],
    [/\b(balance|available balance|my funds)\b/gi, "الرصيد"],
    [/\b(portfolio|my investments)\b/gi, "المحفظة"],
    [/\b(profit|profits|earnings|distribution)\b/gi, "الأرباح"],
    [/\b(KYC|identity verification|verify my identity)\b/gi, "KYC"],
    [/\b(pending requests|pending transactions)\b/gi, "طلبات معلقة"],
    [/\b(last request|latest request|request status)\b/gi, "آخر طلب"],
    [/\b(fees|charges)\b/gi, "الرسوم"],
    [/\b(password|reset password|change password)\b/gi, "كلمة المرور"],
    [/\b(bank account|IBAN)\b/gi, "الحساب البنكي"],
    [/\b(messages|contact support|support)\b/gi, "الرسائل"],
    [/\b(documents|files)\b/gi, "المستندات"],
    [/\b(notifications|alerts)\b/gi, "الإشعارات"],
    [/\b(calculator|return calculator)\b/gi, "حاسبة العائد"],
    [/\b(report|PDF statement|statement)\b/gi, "كشف PDF"],
    [/\b(this page|page contents|explain this page|page buttons|controls)\b/gi, "اشرح الصفحة والأزرار"],
    [/\b(cancel request|cancel)\b/gi, "إلغاء طلب"],
    [/\b(how do I|how to|where is|where can I)\b/gi, "كيف"],
  ];
  let normalized = value;
  for (const [pattern, replacement] of aliases) normalized = normalized.replace(pattern, replacement);
  return normalized;
}

function normalizeAssistantText(value: string): string {
  return value.toLowerCase().replace(/[ًٌٍَُِّْـ]/g, "").replace(/[؟?!.,،؛:()[\]{}]/g, " ").replace(/\s+/g, " ").trim();
}

function assistantPathMatches(pattern: string, pathname: string): boolean {
  const regex = new RegExp("^" + pattern.split("/").map((part) => part.startsWith("[") && part.endsWith("]") ? "[^/]+" : part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("/") + "(?:/.*)?$");
  return regex.test(pathname);
}

function catalogAnswer(question: string, ctx: UserContext, language: "ar" | "en" = "ar"): string {
  const q = normalizeAssistantText(question);
  const englishMode = language === "en";
  const pages = (englishMode ? ctx.pageCatalogEnglish : ctx.pageCatalog) || [];
  const sharedControls = (englishMode ? ctx.sharedControlsEnglish : ctx.sharedControls) || [];
  if (!pages.length) return "";
  const asksPageHelp = /(هذه الصفحه|هذه الصفحة|الصفحه|الصفحة|ماذا يوجد|محتويات|اشرح الصفحة|شرح الصفحة|كيف استخدم|كيف أستخدم|ما وظيفة|وظيفه|الازرار|الأزرار|زر|button|this page|page contents|explain this page|what is on this page|page buttons|controls on this page)/.test(q);
  const currentPage = [...pages].sort((a, b) => b.path.length - a.path.length).find((page) => assistantPathMatches(page.path, ctx.page));
  const sharedPage = currentPage || pages[0];
  const relevantPages = currentPage ? [currentPage] : pages;
  const actionCandidates = [
    ...relevantPages.flatMap((page) => page.actions.map((action) => ({ page, action }))),
    ...(sharedPage ? sharedControls.map((action) => ({ page: { ...sharedPage, title: "عناصر الواجهة المشتركة" }, action })) : []),
  ];
  let best: { page: (typeof pages)[number]; action: (typeof pages)[number]["actions"][number]; score: number } | null = null;
  const words = q.split(" ").filter((word) => word.length > 2);
  for (const candidate of actionCandidates) {
    const label = normalizeAssistantText(candidate.action.label);
    const purpose = normalizeAssistantText(candidate.action.purpose);
    const effect = normalizeAssistantText(candidate.action.effect);
    let score = 0;
    if (label && (q.includes(label) || label.includes(q))) score += 12;
    for (const word of words) {
      if (label.includes(word)) score += 3;
      else if (purpose.includes(word)) score += 1.5;
      else if (effect.includes(word)) score += 0.75;
    }
    if (assistantPathMatches(candidate.page.path, ctx.page)) score += 2;
    if (score > (best?.score || 0)) best = { ...candidate, score };
  }
  if (best && best.score >= 4) {
    const kindLabels: Record<string, string> = { navigation: englishMode ? "Navigation" : "تنقل", local: englishMode ? "Local display change" : "تغيير عرض محلي", api: englishMode ? "Server-side action" : "إجراء يتصل بالخادم", export: englishMode ? "Export/Download" : "تصدير/تنزيل", print: englishMode ? "Print" : "طباعة", conditional: englishMode ? "Conditional on integration/verification" : "مشروط بتكامل/تحقق" };
    return `**${best.action.label} — ${best.page.title}**\n\n${englishMode ? "Purpose" : "وظيفته"}: ${best.action.purpose}.\n\n${englishMode ? "What it does" : "ما يفعله"}: ${best.action.effect}.\n\n${englishMode ? "Action type" : "نوع الإجراء"}: ${kindLabels[best.action.kind || ""] || (englishMode ? "As implemented on the page" : "حسب تنفيذ الصفحة")}.\n\n${best.page.cautions?.length ? `${englishMode ? "Note" : "تنبيه"}: ${best.page.cautions.join(" ")}\n\n` : ""}${englishMode ? "The assistant only explains the action; it does not perform it for you." : "المساعد يشرح الإجراء فقط؛ لا ينفذه نيابة عنك."}`;
  }

  if (currentPage && asksPageHelp) {
    const actionList = [
      ...currentPage.actions,
      ...sharedControls,
    ].map((action) => `• **${action.label}:** ${action.purpose} — ${action.effect}`).join("\n");
    const cautionText = currentPage.cautions?.length ? `\n\n**${englishMode ? "Notes" : "تنبيهات"}:** ${currentPage.cautions.join(" ")}` : "";
    return `**${currentPage.title}**\n\n${currentPage.summary}\n\n**${englishMode ? "Contents" : "المحتويات"}:**\n${currentPage.content.map((item) => `• ${item}`).join("\n")}\n\n**${englishMode ? "Indexed controls and actions" : "الأزرار والإجراءات المفهرسة"}:**\n${actionList}${cautionText}\n\nThis information is based on the source-level interface catalogue. Visible items may vary depending on account status, data, and permissions.`;
  }

  let bestPage: (typeof pages)[number] | null = null;
  let pageScore = 0;
  for (const page of pages) {
    const haystack = normalizeAssistantText(`${page.title} ${page.path} ${page.summary} ${page.content.join(" ")}`);
    const score = words.reduce((sum, word) => sum + (haystack.includes(word) ? 1 : 0), 0);
    if (score > pageScore) { pageScore = score; bestPage = page; }
  }
  if (bestPage && pageScore >= 2) {
    return englishMode ? `**${bestPage.title}** (${bestPage.path})\n\n${bestPage.summary}\n\n**Main contents:** ${bestPage.content.join(", ")}\n\nTo learn about a specific control, mention its visible label or open the page and ask me about its controls.` : `**${bestPage.title}** (${bestPage.path})\n\n${bestPage.summary}\n\nالمحتويات الرئيسية: ${bestPage.content.join("، ")}\n\nلشرح زر بعينه، اذكر اسمه كما يظهر في الصفحة أو افتح الصفحة واسألني عن أزرارها.`;
  }
  return "";
}

// 🧠 قاعدة المعرفة الخاصة بالمنصة (Expert System)
const knowledgeBase = [
  {
    patterns: ["كيف أسحب", "سحب", "أسحب أموال", "طلب سحب"],
    response: "لطلب سحب:\n1. اذهب إلى صفحة 'طلباتي'.\n2. اضغط على زر 'طلب جديد'.\n3. اختر 'سحب' وأدخل المبلغ.\n4. أدخل بيانات البنك والآيبان.\n5. اضغط 'إرسال الطلب'.\nسيتم مراجعة طلبك من قِبل فريق الدعم، وستتلقى إشعاراً فور الموافقة أو التنفيذ."
  },
  {
    patterns: ["كيف أودع", "إيداع", "أودع أموال", "طلب إيداع"],
    response: "لطلب إيداع:\n1. اذهب إلى صفحة 'طلباتي'.\n2. اضغط على زر 'طلب جديد'.\n3. اختر 'إيداع' وأدخل المبلغ.\n4. اضغط 'إرسال الطلب'.\nسيقوم فريق الدعم بمراجعة الإيداع وإضافته إلى محفظتك."
  },
  {
    patterns: ["كم يستغرق", "مدة السحب", "متى يتم"],
    response: "مدة معالجة الطلبات تعتمد على المراجعة والتنفيذ وحالة العملية. لا أملك مدة مضمونة أو وقتاً مؤكداً لهذه العملية. تابع الحالة والتحديثات من صفحة 'الطلبات'، وإذا احتجت توضيحاً أرسل رقم الطلب إلى الدعم."
  },
  {
    patterns: ["إلغاء طلب", "تراجع", "مسح طلب"],
    response: "لإلغاء طلب معلق:\n1. اذهب إلى 'طلباتي'.\n2. ابحث عن الطلب الذي حالته 'معلق' (باللون الأصفر).\n3. اضغط على زر 'إلغاء الطلب' (باللون الأحمر).\n\nملاحظة: لا يمكن إلغاء الطلبات التي تمت الموافقة عليها أو تنفيذها."
  },
  {
    patterns: ["رفض", "لماذا رفض", "سبب الرفض"],
    response: "إذا تم رفض طلبك، يمكنك رؤية السبب بالتفصيل:\n1. اذهب إلى صفحة 'طلباتي'.\n2. ابحث عن الطلب المرفوض (باللون الأحمر).\n3. ستجد صندوقاً أحمر يوضح 'سبب الرفض' مع التاريخ.\nإذا كان السبب غير واضح، يمكنك التواصل مع فريق الدعم عبر صفحة 'الرسائل'."
  },
  {
    patterns: ["أرباح", "الربح", "توزيعات", "ROI", "العائد"],
    response: "تفاصيل أرباحك متاحة في صفحة 'محفظتي' و 'لوحة التحكم':\n- الأرباح المتراكمة: إجمالي ما تم إضافته لك.\n- العائد (ROI): نسبة الأرباح مقارنة برأس المال.\n- الرصيد الإجمالي: رأس المال + الأرباح - السحوبات.\n\nيمكنك تنزيل كشف حساب PDF من صفحة 'محفظتي'."
  },
  {
    patterns: ["رأس المال", "الرصيد", "الفرق بين"],
    response: "لتوضيح الفرق:\n- رأس المال: المبلغ الأصلي الذي أودعته (يُدار من قِبل فريق الدعم).\n- الرصيد: رأس المال + الأرباح المتراكمة - الأموال المسحوبة.\n- الأرباح: المبالغ التي أضافها فريق الدعم لك كعائد استثماري."
  },
  {
    patterns: ["محفظتي", "استثمار", "أصول"],
    response: "صفحة 'محفظتي' تعرض لك:\n- رأس المال الحالي.\n- إجمالي الأرباح المتراكمة.\n- نسبة العائد (ROI).\n- تحليل شهري للأرباح.\n- سجل كامل لكل الأرباح المضافة.\nيمكنك من هناك تنزيل 'كشف PDF' بضغطة زر."
  },
  {
    patterns: ["كشف", "PDF", "تنزيل", "حساب"],
    response: "لتنزيل كشف حسابك:\n1. اذهب إلى صفحة 'محفظتي'.\n2. اضغط على زر 'كشف PDF' في أعلى الصفحة.\n3. ستفتح صفحة جديدة، اضغط على 'طباعة / حفظ PDF'.\n4. اختر 'حفظ كـ PDF' من نافذة الطباعة."
  },
  {
    patterns: ["KYC", "توثيق", "هوية", "بطاقة", "جواز"],
    response: "التحقق من الهوية (KYC) مطلوب لزيادة الأمان:\n1. اذهب إلى 'الملف الشخصي'.\n2. في قسم 'التحقق من الهوية'، اضغط 'رفع وثيقة'.\n3. اختر صورة هويتك الوطنية أو جواز السفر.\n4. سيتم مراجعتها من قِبل فريق الدعم. عند الموافقة، سيصبح حسابك 'موثّق'."
  },
  {
    patterns: ["بانتظار التوثيق", "KYC معلق", "لماذا لم يتم التوثيق"],
    response: "إذا كانت حالة KYC 'بانتظار المراجعة' فهذا يعني أن القرار لم يُسجل بعد. لا أعرض مدة إنجاز غير مؤكدة؛ تابع الحالة في الملف الشخصي ويمكنك مراسلة الدعم من صفحة 'الرسائل'."
  },
  {
    patterns: ["كلمة المرور", "نسيت", "تغيير السر"],
    response: "لتغيير كلمة المرور:\n1. اذهب إلى 'الملف الشخصي'.\n2. قسم 'الأمان'، اضغط 'تغيير' بجانب كلمة المرور.\n3. أدخل الكلمة الحالية والجديدة.\n\nإذا نسيت كلمتك تماماً، تواصل مع فريق الدعم لإعادة تعيينها."
  },
  {
    patterns: ["2FA", "مصادقة", "أمان", "حماية"],
    response: "المصادقة الثنائية (2FA) تضيف طبقة أمان إضافية لحسابك:\n1. اذهب إلى 'الملف الشخصي'.\n2. قسم 'الأمان'.\n3. اضغط 'تفعيل' بجانب المصادقة الثنائية.\nنوصي بشدة بتفعيلها لحماية محفظتك."
  },
  {
    patterns: ["حذف الحساب", "إلغاء الحساب"],
    response: "لا يظهر في المنصة حالياً إجراء ذاتي موثق لحذف حساب المستثمر نهائياً. لا تضغط أي زر أو تتبع خطوات حذف غير موجودة. لطلب إغلاق الحساب أو الاستفسار عن الاحتفاظ بالسجلات، تواصل مع فريق الدعم عبر صفحة 'الرسائل'. لا تفترض أن الرصيد أو السجلات ستُحذف تلقائياً."
  },
  {
    patterns: ["تعديل الصورة", "الصورة الرمزية", "تغيير الصورة"],
    response: "لتغيير صورتك الشخصية:\n1. اذهب إلى 'الملف الشخصي'.\n2. اضغط على زر 'رفع' بجانب دائرتك الرمزية.\n3. اختر صورة من جهازك.\nستظهر صورتك الجديدة في الشريط العلوي وفي صفحة المحادثات."
  },
  {
    patterns: ["رسالة", "دردشة", "مدير", "تواصل"],
    response: "للتواصل مع مديرك:\n1. اذهب إلى صفحة 'الرسائل' (في القائمة الجانبية).\n2. اكتب رسالتك في الحقل السفلي واضغط إرسال.\n3. سيتم إشعار فريق الدعم فوراً. يمكنك رؤية ردوده في نفس الصفحة."
  },
  {
    patterns: ["مستند", "وثيقة", "مشاركة"],
    response: "للمستندات والوثائق:\nاذهب إلى صفحة 'المستندات' لرؤية جميع الملفات (تقارير، اتفاقيات) التي شاركها فريق الدعم معك. يمكنك تنزيلها بضغطة زر."
  },
  {
    patterns: ["من أنت", "ما هذا", "المنصة", "InvestorDesk"],
    response: "أنا المساعد الذكي لمنصة InvestorDesk. المنصة مخصصة لإدارة علاقات المستثمرين، حيث يمكنك متابعة محفظتك، طلبات السحب والإيداع، والأرباح. فريق الدعم هو المسؤول عن اتخاذ القرارات المالية، وأنا هنا لمساعدتك في استخدام المنصة."
  },
  {
    patterns: ["شكرا", "ممتاز", "رائع"],
    response: "العفو، هذا واجبي! 🌟\nسعيد جداً بخدمتك. تذكّر دائماً: نجاحك هو نجاحنا، وأي استفسار — أنا هنا.\n\nبالتوفيق في رحلتك الاستثمارية! 💚"
  },
  {
    patterns: ["iban", "الآيبان", "رقم الحساب", "بنك المكتب", "تحويل بنكي"],
    response: "بيانات التحويل البنكي:\n1. افتح صفحة 'الإيداع'.\n2. اختر المنصة (سعودية/خليجية/رقمية).\n3. اختر البنك الذي تريد التحويل إليه.\n4. ستظهر لك بطاقة تحتوي على:\n   • اسم المستفيد (مكتب InvestorDesk)\n   • رقم IBAN الكامل\n   • تحذير الشبكة (يجب أن يطابق نوع التحويل: محلي/دولي)\n5. اضغط 'نسخ' لنسخ الآيبان.\n6. نفذ التحويل من تطبيق بنكك.\n\n⚠️ استخدم نفس الاسم المسجل في حسابك، وإلا سيُرفض التحويل."
  },
  {
    patterns: ["عملة رقمية", "كريبتو", "بيتكوين", "إيثيريوم", "USDT", "محفظة رقمية", "crypto"],
    response: "الإيداع بالعملات الرقمية:\n1. صفحة 'الإيداع' → اختر 'منصة رقمية'.\n2. اختر العملة (BTC / ETH / USDT وغيرها).\n3. سيظهر عنوان المحفظة (Wallet Address) + تحذير الشبكة (TRC20 / ERC20 ...).\n4. انسخ العنوان وأرسل المبلغ من محفظتك.\n5. أرسل رقم العملية (TXID) عبر صفحة 'الرسائل' لتأكيد الإيداع.\n\n⚠️ استخدم الشبكة الصحيحة، وإلا ستُفقد الأموال ولا يمكن استرجاعها."
  },
  {
    patterns: ["تغيير البنك", "تحديث الآيبان", "تعديل الحساب البنكي", "بنك جديد"],
    response: "لتحديث حسابك البنكي:\n1. اذهب إلى 'الملف الشخصي'.\n2. قسم 'البيانات البنكية'.\n3. أدخل الآيبان الجديد واسم البنك.\n4. اضغط 'حفظ'.\n\n⚠️ قد يُطلب منك رفع صورة شيك ملغي أو كشف حساب جديد. المدة المعتادة: 24 ساعة للمراجعة."
  },
  {
    patterns: ["نسيت كلمة المرور", "استعادة", "إعادة تعيين", "forgot", "reset"],
    response: "لاستعادة كلمة المرور:\n1. اذهب إلى صفحة تسجيل الدخول.\n2. اضغط 'نسيت كلمة المرور؟'.\n3. أدخل بريدك الإلكتروني المسجل.\n4. ستصلك رسالة على بريدك خلال دقائق مع رابط إعادة التعيين.\n\nإذا لم تصلك، تحقق من مجلد 'Spam' أو تواصل مع الدعم."
  },
  {
    patterns: ["لا أستطيع الدخول", "خطأ في الدخول", "login", "خطأ", "لم يسجل"],
    response: "إذا واجهت مشكلة في الدخول، تحقق من كتابة البريد وكلمة المرور بشكل صحيح، واقرأ نص رسالة الخطأ كما يظهر. إذا كان الحساب مقفلاً أو ظهرت رسالة محاولات كثيرة، اتبع مدة الانتظار التي تعرضها المنصة ولا تعتمد على مدة تخمينية. إذا استمرت المشكلة، تواصل مع الدعم من قناة موثوقة."
  },
  {
    patterns: ["إشعار", "إشعارات", "تنبيه", "notification"],
    response: "الإشعارات تظهر في أيقونة الجرس أعلى الشاشة:\n- إشعارات الطلبات (موافقة/رفض).\n- إشعارات الأرباح.\n- رسائل الدعم.\n\nلإدارتها: 'الملف الشخصي' → قسم 'الإشعارات' → خصص ما يصلك (بريد + داخل المنصة)."
  },
  {
    patterns: ["الحد الأدنى", "minimum", "أقل مبلغ", "رسوم", "عمولة", "fee"],
    response: "الحدود الفعلية للعمليات (من إعدادات المنصة):\n• **البنوك السعودية**: 100 - 500,000 ر.س.\n• **البنوك الخليجية**: 200 - 100,000 (AED/QAR).\n• **USDT (TRC20)**: 10 - 100,000.\n• **USDT (ERC20)**: 20 - 100,000.\n• **BTC**: 0.0005 - 5.\n• **ETH**: 0.01 - 50.\n\n⚠️ الرسوم الفعلية (المنصة + التحويل) محددة في اتفاقيتك — راجع 'المستندات' أو راسل الدعم."
  },
  {
    patterns: ["لوحة التحكم", "dashboard", "المؤشرات", "إحصاءات", "widgets"],
    response: "لوحة التحكم تعرض:\n• الرصيد الإجمالي (رأس المال + الأرباح - السحوبات).\n• الأرباح المتراكمة (كل الأرباح منذ البداية).\n• نسبة العائد ROI (الأرباح ÷ رأس المال).\n• آخر الطلبات (معلق/موافق/مرفوض).\n• زر سريع للإيداع والسحب.\n• رسم بياني للأداء الشهري.\n\nكل بطاقة قابلة للنقر وتفتح تفاصيلها."
  },
  {
    patterns: ["تسجيل الخروج", "خروج من الأجهزة", "sessions", "الأجهزة المتصلة"],
    response: "لإدارة الجلسات:\n1. 'الملف الشخصي' → قسم 'الأمان'.\n2. 'الجلسات النشطة' تعرض كل الأجهزة المسجل عليها.\n3. اضغط 'إنهاء' بجانب أي جهاز لإخراجه فوراً.\n\nننصح بمراجعة هذه القائمة دورياً، وإنهاء أي جلسة لا تتعرف عليها."
  },
  {
    patterns: ["تقرير", "تقارير", "كشف شهري", "annual", "monthly"],
    response: "للتقارير:\n1. صفحة 'محفظتي' → زر 'كشف PDF' (تقرير شامل).\n2. صفحة 'الطلبات' → تصدير Excel/CSV.\n3. صفحة 'المستندات' → تقارير رسمية (اتفاقيات، كشوف موقعة).\n\nالتقارير الشهرية تُنشر تلقائياً في أول كل شهر في صفحة 'المستندات'."
  },
  {
    patterns: ["كيف أسجل", "تسجيل جديد", "فتح حساب", "إنشاء حساب", "أريد حساب"],
    response: "يُنشئ المدير حسابك الاستثماري ويعتمده أولاً، ثم يرسل لك رابط تفعيل الدخول عندما تطلب الوصول إلى حسابك. افتح الرابط، عيّن كلمة المرور، ثم سجّل الدخول بالبريد وكلمة المرور. سيظهر لك الحساب والمحفظة والأرباح الموجودة مسبقاً دون إنشاء حساب أو رصيد جديد. إذا انتهت صلاحية الرابط، اطلب من المدير إصدار رابط جديد."
  },
  {
    patterns: ["لم يصلني رابط", "لم يصل تفعيل", "تأكيد البريد", "بريد التفعيل", "spam"],
    response: "إذا لم يصلك رابط تفعيل البريد:\n1. تحقق من مجلد 'Spam' أو 'Promotions'.\n2. تأكد أنك أدخلت البريد صحيحاً (بدون مسافات).\n3. انتظر 5-10 دقائق (قد يتأخر الإرسال).\n4. إذا استمر، راسل الدعم من صفحة 'الرسائل' مع بريدك المسجل، وسيُعاد التفعيل يدوياً."
  },
  {
    patterns: ["كيف أبدأ", "مستثمر جديد", "أول مرة", "جديد في المنصة", "بدأت"],
    response: "مرحباً بك! خطوات البدء:\n1. ✅ سجّل دخول وحدّث ملفك الشخصي (الاسم، الجوال، الصورة).\n2. ✅ ارفع وثائق الهوية (KYC) — إلزامي للسحب.\n3. ✅ أضف حسابك البنكي (الآيبان + اسم المستخدم).\n4. ✅ ابدأ بإيداع (بنكي أو كريبتو) من صفحة 'الإيداع'.\n5. ✅ بعد اعتماد الإيداع، ستظهر قيمة محفظتك في 'لوحة التحكم'.\n6. ✅ تابع الأرباح في 'محفظتي'.\n\nلأي خطوة، افتح صفحة 'الرسائل' للتواصل مع فريق الدعم."
  },
  {
    patterns: ["ROI", "ما هو ROI", "العائد على الاستثمار", "نسبة العائد"],
    response: "ROI (العائد على الاستثمار):\n• المعادلة: (الأرباح ÷ رأس المال) × 100.\n• مثال: إذا استثمرت 1000 وحصلت على 200 ربح → ROI = 20%.\n• يظهر في: لوحة التحكم، محفظتي، تقرير PDF.\n• في المنصة: يُحسب على أساس رأس المال الكلي (وليس فقط الاستثمار النشط).\n\n⚠️ ROI ≠ IRR (الأخير يراعي الوقت)."
  },
  {
    patterns: ["IRR", "ما هو IRR", "معدل العائد الداخلي"],
    response: "IRR (معدل العائد الداخلي):\n• مؤشر يقيس ربحية الاستثمار مع مراعاة الوقت.\n• يظهر في 'مقاييس الأداء' في لوحة التحكم.\n\n⚠️ **مهم**: إذا رأيت قيمة غير منطقية (مثل ملايين أو مليارات %)، فهذا خلل تقني معروف في حساب IRR عند فترات قصيرة. **راسل الدعم فوراً** برقم الطلب وصورة للشاشة.\n\nللمقارنة العملية، استخدم ROI بدلاً منه (يظهر في لوحة التحكم أيضاً)."
  },
  {
    patterns: ["MOIC", "ما هو MOIC", "DPI", "TVPI", "معنى المؤشرات"],
    response: "المؤشرات الثلاثة (كما تُحسب فعلياً في المنصة):\n• **MOIC** = (القيمة الحالية + المبالغ المسحوبة) ÷ رأس المال. مثال: 1.5x = استرددت 1.5 ضعف رأس مالك.\n• **DPI** = المبالغ المسحوبة ÷ رأس المال. يقيس السيولة الفعلية المستلمة.\n• **TVPI** = (القيمة الحالية + المبالغ المسحوبة) ÷ رأس المال. مجموع MOIC + DPI.\n\nكلها تظهر في 'مقاييس الأداء' بـ لوحة التحكم."
  },
  {
    patterns: ["كيف أغيّر العملة", "تغيير العملة", "العملة المفضلة", "دولار", "ريال", "دينار"],
    response: "لتغيير عملة العرض:\n1. الحساب → العملة المفضلة.\n2. اختر من: SAR (ر.س)، USD ($)، AED (د.إ)، KWD (د.ك)، QAR (ر.ق)، BHD (د.ب)، OMR (ر.ع).\n3. تُحدَّث كل الصفحات فوراً: لوحة التحكم، المحفظة، العمليات، الإيداع، السحب، الحاسبة.\n\n⚠️ القيم الرقمية لا تتغيّر — فقط العرض. رصيدك الحقيقي ثابت (يُخزَّن بالريال السعودي داخلياً)."
  },
  {
    patterns: ["الاستثمار", "هل المنصة تستثمر", "كيف أستثمر", "أين أضع أموالي", "فرصة"],
    response: "InvestorDesk **أداة إدارية** لعلاقات المستثمرين، وليست منصة استثمار مباشر.\n• فريق الدعم (المدير) هو من يدير الاستثمارات نيابةً عنك.\n• أنت تودع → فريق الدعم يستثمر → الأرباح تُضاف لمحفظتك.\n• لا يمكنك اختيار أسهم/صناديق بنفسك من المنصة.\n\nللاستفسار عن استراتيجية استثمارك، تواصل مع مديرك من صفحة 'الرسائل'."
  },
  {
    patterns: ["مضمون", "خطر", "أخسر", "خسارة", "هل الأموال آمنة", "ضمان"],
    response: "⚠️ **الاستثمار ينطوي على مخاطر، ولا يوجد ضمان**.\n• المنصة أداة إدارية — لا تقدم توصيات استثمارية.\n• قيمة محفظتك قد تنخفض أو ترتفع.\n• راجع مستشارك المالي قبل أي قرار.\n• فريق الدعم مسؤول عن تنفيذ القرارات، وليس عن ضمان الأرباح.\n\nللاطلاع على أداء محفظتك الحالي: صفحة 'محفظتي'."
  },
  {
    patterns: ["توزيع الأرباح", "كيف تُحسب الأرباح", "متى الأرباح", "دورة الأرباح", "توزيعات"],
    response: "آلية توزيع الأرباح:\n1. فريق الدعم يحدد مبلغ التوزيع دورياً (شهرياً/ربع سنوياً حسب سياسة حسابك).\n2. يُسجَّل التوزيع في 'محفظتي → سجل الأرباح'.\n3. يُضاف تلقائياً لرصيدك المتاح.\n4. يمكنك سحبها أو تركها لإعادة الاستثمار.\n\n📅 موعد التوزيع القادم يظهر في لوحة التحكم (بطاقة 'التوزيع القادم')."
  },
  {
    patterns: ["الزكاة", "الضريبة", "ضرائب", "tax", "vat"],
    response: "الضرائب والزكاة:\n• المنصة **لا تحسب** الزكاة أو الضرائب.\n• القيم المعروضة إجمالية (بدون خصم زكوي أو ضريبي).\n• راجع محاسبك أو هيئة الزكاة والضريبة في بلدك.\n• يمكنك تنزيل 'كشف PDF' من محفظتي لأغراض الإقرار الضريبي.\n\n⚠️ المنصة لا تقدم استشارات ضريبية."
  },
  {
    patterns: ["الرسوم", "عمولة", "كم تأخذ المنصة", "fee", "تكلفة"],
    response: "الرسوم المطبقة على حسابك تحددها اتفاقية المستثمر — راجعها من:\n• صفحة 'المستندات' → 'اتفاقية المستثمر (PDF)'.\n\nما هو مؤكد دائماً:\n• **رسوم التحويل البنكي الخارجي**: يتحملها المستثمر (تختلف حسب البنك).\n• **رسوم شبكة الكريبتو (Gas)**: يتحملها المستثمر.\n• **رسوم الإدارة**: كما هي في اتفاقيتك.\n\n⚠️ لا تفترض رسوماً محددة — راجع اتفاقيتك أو راسل الدعم."
  },
  {
    patterns: ["الحد الأقصى", "أقصى مبلغ", "maximum", "سقف السحب", "سقف الإيداع"],
    response: "الحدود:\n• **الإيداع البنكي**: 100 - 500,000 ر.س (حسب البنك).\n• **السحب البنكي**: 100 - 500,000 ر.س.\n• **USDT**: 20 - 100,000 USDT.\n• **BTC**: 0.0005 - 5 BTC.\n• **ETH**: 0.01 - 50 ETH.\n\nالحد الأدنى والأقصى يظهران تلقائياً عند اختيار البنك/العملة في صفحة الإيداع أو السحب."
  },
  {
    patterns: ["وقت الإيداع", "كم يستغرق الإيداع", "مدة الإيداع", "متى يصل", "معالجة"],
    response: "لا توجد مدة ثابتة أستطيع ضمانها للإيداع. التحويل البنكي يعتمد على البنك والتحقق، والتحويل الرقمي يعتمد على الشبكة وعدد التأكيدات ومراجعة العملية. احتفظ بإيصال التحويل أو TXID، واتبع تعليمات صفحة الإيداع، ولا ترسل الأموال قبل التأكد من الشبكة والعنوان."
  },
  {
    patterns: ["تأخر", "لم يصل السحب", "لم يصل الإيداع", "تأخير", "متأخر", "أين المبلغ"],
    response: "إذا تأخر طلبك، افتح 'الطلبات' واقرأ الحالة وآخر تحديث وسبب الرفض إن وجد. لا أستطيع تحديد مدة إنجاز غير معروضة في بيانات الطلب. أرسل رقم الطلب إلى الدعم عبر 'الرسائل' إذا احتجت مراجعة بشرية."
  },
  {
    patterns: ["حالة الطلب", "أين طلبي", "تتبع الطلب", "معرفة الحالة", "WIN"],
    response: "للتتبع:\n1. صفحة 'العمليات'.\n2. ابحث برقم الطلب أو تصفح التبويبات: الكل، معلقة، معتمدة، مرفوضة.\n3. اضغط الطلب لرؤية:\n   • رقم الطلب (REQ-YYYYMMDD-XXXX).\n   • الحالة + آخر تحديث.\n   • المبلغ والعملة.\n   • إن كان مرفوضاً: سبب الرفض.\n   • إن كان إيداعاً معتمداً: بيانات الحساب للتحويل.\n\nالحالات: قيد المراجعة → معتمد → منفذ / مرفوض / ملغى."
  },
  {
    patterns: ["الجلسات", "من دخل حسابي", "أجهزة أخرى", "إنهاء الجلسة", "sessions"],
    response: "إدارة الجلسات:\n1. الحساب → الخصوصية والأمان → الجلسات.\n2. تعرض كل الأجهزة المسجلة (iPhone، Windows، إلخ) مع IP والوقت.\n3. اضغط X بجانب أي جهاز لإنهائه فوراً.\n4. زر 'إنهاء كل الجلسات الأخرى' — يخرج كل الأجهزة إلا الحالي.\n\n⚠️ راجع القائمة دورياً، وأي جلسة لا تتعرف عليها = غيّر كلمة المرور فوراً."
  },
  {
    patterns: ["تغيير البريد", "تغيير الإيميل", "بريد جديد", "email change"],
    response: "لتغيير البريد الإلكتروني:\n• حقل البريد **مقفل** (لأسباب أمنية).\n• للتبديل، راسل الدعم من صفحة 'الرسائل' مع:\n  • البريد القديم.\n  • البريد الجديد المطلوب.\n  • صورة هويتك (للمطابقة).\n• المدة: 24 ساعة مراجعة."
  },
  {
    patterns: ["تغيير الجوال", "تغيير الهاتف", "رقم جديد", "phone"],
    response: "لتحديث رقم الجوال:\n1. الحساب → المعلومات الشخصية.\n2. حقل 'رقم الجوال'.\n3. أدخل الرقم الجديد (بصيغة دولية: +966...).\n4. اضغط 'حفظ التغييرات'.\n\n⚠️ يُستخدم رقم الجوال للتحقق في حالات استرجاع الحساب."
  },
  {
    patterns: ["الرقم الوطني", "الهوية", "رقم الهوية", "national id"],
    response: "رقم الهوية الوطنية:\n• يُطلب في رفع KYC فقط.\n• لا يظهر في ملفك الشخصي العلني.\n• يُستخدم للمطابقة القانونية مع الحساب البنكي.\n• إن كان مسجلاً خطأً، راسل الدعم لتصحيحه."
  },
  {
    patterns: ["تغيير الاسم", "الاسم خطأ", "تصحيح الاسم", "name change"],
    response: "لتغيير اسمك المسجل:\n1. الحساب → المعلومات الشخصية.\n2. عدّل حقل 'الاسم الكامل'.\n3. احفظ.\n\n⚠️ **إن كنت موثقاً (KYC verified)**: تغيير الاسم يتطلب إعادة التحقق — راسل الدعم مع صورة هويتك المحدثة.\n\nالاسم يجب أن يطابق اسمك في الحساب البنكي، وإلا سيُرفض السحب."
  },
  {
    patterns: ["كشف حساب", "تحميل كشف", "كشف مفصل", "statement", "pdf كشف"],
    response: "لتحميل كشف الحساب:\n1. صفحة 'محفظتي'.\n2. اضغط زر 'كشف PDF' أعلى الصفحة.\n3. تفتح صفحة جديدة بتفاصيل كاملة:\n   • رأس المال + الأرباح + الرصيد الحالي.\n   • كل التوزيعات (مع التواريخ).\n   • كل المعاملات (إيداع، سحب، أرباح).\n   • نسب العائد (ROI).\n4. اضغط 'طباعة / حفظ PDF'.\n5. اختر 'حفظ كـ PDF'.\n\n📄 الكشف يحمل ترويسة رسمية ورقم المستثمر."
  },
  {
    patterns: ["تصدير البيانات", "GDPR", "بياناتي", "export", "حق الوصول"],
    response: "لتصدير كل بياناتك:\n1. الحساب → خيارات متقدمة → تصدير البيانات.\n2. يُحمَّل ملف JSON يحتوي:\n   • معلوماتك الشخصية.\n   • حساباتك البنكية.\n   • وثائق KYC.\n   • تاريخ كامل للطلبات (إن أردت أضف طلب كامل مخصص).\n\n📁 احفظ الملف في مكان آمن. لا تشاركه مع أحد."
  },
  {
    patterns: ["فتح حساب لشخص آخر", "مستثمر آخر", "نيابة", "وكيل", "power of attorney"],
    response: "لا يمكن للمستثمر فتح حساب لغيره.\n• كل حساب مرتبط بمستثمر واحد بهويته.\n• لفتح حساب لشركة أو صندوق، راسل الدعم مباشرة (إجراء خاص).\n• للحسابات المشتركة، يتطلب اتفاقية موقعة + هويات جميع الأطراف.\n\n⚠️ فتح حسابات وهمية يُعرّض صاحبه للمسؤولية القانونية."
  },
  {
    patterns: ["الأسهم", "صناديق", "أسهم محددة", "تداول", "trading"],
    response: "InvestorDesk **لا يوفر تداولاً مباشراً**.\n• أنت لا تختار أسهماً أو صناديق معينة.\n• فريق الدعم يستثمر نيابةً عنك وفق سياستك (راجع اتفاقية المستثمر).\n• كل ما تراه في المنصة هو **تقارير إدارية** عن محفظتك.\n\nإذا كنت تريد استثماراً خاصاً، راسل مديرك."
  },
  {
    patterns: ["نسبة الملكية", "حصة", "كم أملك", "ownership"],
    response: "لرؤية حصتك:\n• صفحة 'محفظتي'.\n• بطاقة 'إجمالي قيمة المحفظة'.\n• المؤشرات: رأس المال، الأرباح، ROI، MOIC.\n\nنسبة الملكية الدقيقة (مثلاً 3.5% من صندوق كذا) تظهر في 'اتفاقية المستثمر' (المستندات)."
  },
  {
    patterns: ["الاستفسار عن استثمار", "قيمة عادلة", "fair value", "قيمة سوقية"],
    response: "القيمة الحالية لمحفظتك:\n• تظهر في لوحة التحكم (بطاقة NAV).\n• تتحدث كل 15 ثانية (LiveData).\n• تشمل: رأس المال + الأرباح المتراكمة - السحوبات.\n\n⚠️ القيمة 'سوقية' بحسب آخر تقييم من فريق الدعم — قد تتأخر عن السوق الفعلي."
  },
  {
    patterns: ["الاستعلام عن محفظتي", "قيمة محفظتي", "رصيدي", "كم أملك الآن"],
    response: "لرؤية رصيدك الحالي:\n• **سريع**: لوحة التحكم → NAV.\n• **مفصّل**: محفظتي → كل التفاصيل.\n• **لحظي**: يظهر دائماً في رأس الشاشة (زاوية).\n\nالرصيد = رأس المال + الأرباح المتراكمة - السحوبات المكتملة."
  },
  {
    patterns: ["تحويل لمستثمر آخر", "إرسال أموال", "تحويل داخلي", "transfer"],
    response: "التحويل بين المستثمرين **غير مدعوم** حالياً.\n• لا يمكنك إرسال رصيد لمستثمر آخر.\n• السحب متاح فقط لحسابك البنكي أو محفظتك الرقمية.\n• للتحويلات بين الأقارب/الشركات، راسل الدعم (إجراء خاص باتفاقية).\n\n⚠️ المنصة لا تسمح بتحويلات داخلية بين الحسابات."
  },
  {
    patterns: ["الاستفسار عن كود", "رمز التفعيل", "2FA code", "Google Authenticator"],
    response: "إذا فقدت الوصول إلى تطبيق المصادقة، لا تشارك رموز التحقق أو كلمات المرور مع أي شخص. استخدم مسار استعادة الحساب الرسمي الظاهر في صفحة الدخول أو تواصل مع الدعم للتحقق من هويتك. لا أستطيع تعطيل 2FA أو تجاوزها نيابة عنك."
  },
  {
    patterns: ["موقع الشركة", "العنوان الفعلي", "مكتب", "office", "زورونا"],
    response: "العنوان الرسمي للمكتب موضح في:\n• 'سياسة الخصوصية' (في التذييل).\n• 'اتفاقية المستثمر' (المستندات).\n\n📍 لا يظهر على هذه الصفحة العلنية — للتواصل الرسمي، استخدم:\n• صفحة 'الرسائل' (الأسرع).\n• البريد المذكور في 'سياسة الخصوصية'.\n• لا نستقبل زواراً بدون موعد مسبق."
  },

  {
    patterns: ["تحديث البيانات البنكية", "الآيبان القديم", "بنك مختلف", "different bank"],
    response: "لتحديث الحساب البنكي:\n1. الحساب → الحسابات البنكية.\n2. اضغط 'إضافة حساب'.\n3. أدخل: اسم البنك، اسم صاحب الحساب، الآيبان الجديد.\n4. اضغط 'حفظ'.\n5. عيّنه كافتراضي إذا أردت.\n\n⚠️ **قبل السحب**: يجب أن يكون الآيبان **مطابقاً لاسمك المسجل** وإلا سيُرفض.\n\n✅ للتحقق قبل السحب: قم بتحويل 1 ر.س تجريبي من البنك، وتأكد أنه وصل."
  },
  {
    patterns: ["حساب موقوف", "موقوف", "suspended", "لا أستطيع الدخول"],
    response: "إذا كان حسابك موقوفاً:\n• تظهر لك رسالة 'حسابك معلّق' + السبب.\n• التواصل عبر البريد الرسمي (ليس صفحة الرسائل لأنها قد تكون مقفلة).\n• الأسباب المحتملة: نشاط مريب، مستندات منتهية، شكوى قانونية.\n\n📧 راسل الدعم بالبريد + صورة هويتك لمراجعة الحالة."
  },
  {
    patterns: ["طلب إلغاء الحساب", "توقف", "إغلاق", "quit", "cancel account"],
    response: "لا توجد في الواجهة الحالية خطوات حذف حساب ذاتي مؤكدة. إذا أردت إغلاق الحساب أو معرفة سياسة الاحتفاظ بالبيانات، تواصل مع الدعم واطلب توضيحاً مكتوباً قبل أي إجراء مالي. لا تسحب أو تنقل أموالاً بناءً على افتراضات المساعد."
  },
  {
    patterns: ["سؤال عشوائي", "شيء آخر", "ما لا تعرفه", "help me", "أحتاج مساعدة"],
    response: "إذا لم أستطع الإجابة بدقة، الخيارات:\n1. صِغ سؤالك بكلمات بسيطة (مثل: 'كيف أسحب؟').\n2. راجع صفحة 'الحساب → الأسئلة الشائعة'.\n3. راسل فريق الدعم البشري عبر 'الرسائل'.\n\n📋 أستطيع مساعدتك في:\n• الإيداع والسحب.\n• KYC والتوثيق.\n• الأرباح والمؤشرات المالية.\n• تغيير العملة والأمان.\n• إدارة الحساب."
  },
    {
    patterns: ["لماذا أنا هنا", "لماذا انا", "من أدخلني", "من أنشأ حسابي", "لماذا وصلتني رسالة", "كيف وصلت للمنصة", "لماذا أحصل على هذه الخدمة", "دعوة", "من جابني", "من ارسلني", "كيف دخلت", "ليش انا هنا", "لماذا انا موجود", "من وراي"],
    response: "حسابك في InvestorDesk أُنشئ من قِبل **فريق الدعم/المدير المسؤول عنك** — وليس من تسجيل ذاتي في المنصة.\n\n• المنصة لا تُظهر تفاصيل إنشاء الحساب (من أنشأه، لماذا، بأي صلاحية) في الواجهة.\n• يُنصح بتغيير كلمة المرور فوراً من: الحساب → الخصوصية والأمان → كلمة المرور.\n\n❓ للاستفسار عن سبب إنشاء حسابك، أو من المسؤول عنك:\n• افتح صفحة 'الرسائل'.\n• اكتب رسالة مباشرة للفريق — سيُجيبك المسؤول عن حسابك."
  },
  {
    patterns: ["من هو مديري", "اسم المدير", "من يدير حسابي", "الدعم الفني"],
    response: "المنصة **لا تعرض اسم مدير محدد** في الواجهة.\n• أي رسائل تظهر باسم **'الدعم الفني'** هي من فريق المدير المسؤول عنك.\n• هو من يُوافق على طلبات الإيداع والسحب، ويُوزّع الأرباح.\n• للتواصل: صفحة 'الرسائل' → محادثة 'الدعم الفني'.\n\n❓ إذا احتجت اسم مديرك شخصياً، اطلبه في رسالة مباشرة عبر صفحة 'الرسائل'."
  },
    {
    patterns: [
      "مرحبا", "مرحبا بك", "مرحبتين", "مرحبتين والله",
      "أهلا", "أهلاً", "أهلا وسهلا", "أهلا وسهلاً", "أهلاً وسهلاً",
      "هلا", "هلا والله", "يا هلا", "هلا بك", "هلا فيك", "هلا وغلا", "هلا والله ومرحبا",
      "أهلين", "أهلين وسهلين", "يا أهلين",
      "حياك", "حياك الله", "الله يحييك", "حياكم", "يا حياك",
      "صباح الخير", "صباح النور", "صباح الفل", "صباح الورد", "صباحك سعيد", "صباحكم سعيد", "صباح الخير عليك",
      "مساء الخير", "مساء النور", "مساء الفل", "مساء الورد", "مساءك سعيد", "مساءكم سعيد", "مساء الخير عليك",
      "تحية طيبة", "تحياتي", "تحياتي لك", "خالص التحية",
      "الو", "الوه", "الوو", "الووو", "ألو", "ألوه",
      "هاي", "يا هلا", "هلا وغلا", "يا مرحبا"
    ],
    response: "أهلاً وسهلاً ومرحباً بك! 🌟\nنوّرت المنصة! أنا المساعد الذكي لـ InvestorDesk — جاهز لخدمتك في أي وقت، بأي استفسار وبكل سرور.\n\nكيف أقدر أساعدك اليوم؟\n• 💰 سحب أو إيداع\n• 📊 محفظتك وأرباحك\n• 🛡️ الأمان وتوثيق الهوية (KYC)\n• 💱 العملات وأسعار الصرف\n• 📄 الكشوف والتقارير\n\nتفضل، اسألني بأي صيغة تريد — أنا أفهمك."
  },
  {
    patterns: [
      "hi", "hello", "hey", "good morning", "good evening", "good afternoon", "greetings", "howdy", "yo"
    ],
    response: "Welcome! 🌟\nI'm the InvestorDesk smart assistant. I can help you with deposits, withdrawals, KYC, portfolio, and more.\n\n☝️ For full support, please write in Arabic — the platform is in Arabic, and I'll understand you better.\n\nأهلاً بك! يرجى كتابة سؤالك بالعربية للحصول على أفضل إجابة."
  },
  {
    patterns: ["السلام عليكم", "السلام عليكم ورحمة الله", "سلام عليكم", "وعليكم السلام", "السلام"],
    response: "وعليكم السلام ورحمة الله وبركاته! 🌟\nمرحباً بك في InvestorDesk. أنا المساعد الذكي، جاهز لخدمتك بكل احترافية وإيجابية.\n\nكيف يمكنني مساعدتك اليوم؟ يمكنك سؤالي عن:\n• عمليات السحب والإيداع\n• محفظتك وأرباحك\n• توثيق الهوية (KYC)\n• الأمان وحماية الحساب\n\nتفضل، أنا هنا لأجلك."
  },
  {
    patterns: [
      "كيف حالك", "كيف حالكم", "كيف الحال", "كيف حالك اليوم", "كيف حالك يا طيب", "كيف حالك يا غالي",
      "كيفك", "كيفك يا طيب", "كيفك يا غالي", "كيفك يا صاحبي", "كيفكم",
      "شلونك", "شلونكم", "شلون الحال", "وشلونك",
      "وش أخبارك", "أخبارك", "أخبارك اليوم", "وش لونك", "شخبارك",
      "عساك بخير", "عساك طيب", "عساكم بخير",
      "كيف الأمور", "كيف الدنيا معاك", "طيب حالك", "طيب أنت",
      "ازيك", "إزيك", "إزيكم", "إزاي الحال", "إيه الأخبار", "شو أخبارك"
    ],
    response: "بخير والحمد لله، أسأل عنك! 😊\nأنا هنا دائماً لخدمتك بطاقة إيجابية وتركيز كامل. جاهز لمساعدتك في أي استفسار يخص محفظتك أو حسابك.\n\nتفضل، ما الذي تحتاجه اليوم؟"
  },
  {
    patterns: ["هل تفهم", "تفهمني", "تفهم كلامي", "تسمعني", "هل انت ذكي", "فاهم"],
    response: "بالتأكيد! 🧠\nأنا مساعد آلي (Rule-based) مدرب على أكثر من 75 سيناريو يخص المنصة. أستطيع فهم أسئلتك حتى لو كتبتها بعامية أو بطريقة مختلفة، وأوجهك دائماً للحل الصحيح.\n\nجرب أن تسألني بأي صيغة تريد — سأفهمك. وإذا احتجت تفصيلاً أعمق، فريق الدعم البشري جاهز في صفحة 'الرسائل'. 🤝"
  },
  {
    patterns: ["محتاج مساعده", "احتاج مساعدة", "ساعدني", "اغيثوني", "ابغى حل", "ابي حل", "محتار", "ما اعرف"],
    response: "حاضر! 💪\nأنا هنا لخدمتك، ولن أدخر جهداً في مساعدتك حتى تجد الحل.\n\nأخبرني أين تحتاج المساعدة بالضبط:\n• مشكلة في الدخول؟\n• استفسار عن سحب أو إيداع؟\n• توثيق هوية (KYC)؟\n• تحديث بيانات؟\n\nاكتب سؤالك بكلماتك الخاصة، وسأوجهك للخطوة الصحيحة فوراً. وإذا كان الأمر معقداً، سأوصلك بالدعم البشري في ثوانٍ. 🤝"
  },
  {
    patterns: ["هل أنت حقيقي", "هل أنت روبوت", "AI", "ذكاء اصطناعي", "كيف تعمل"],
    response: "أنا مساعد آلي (Rule-based + Context-aware) — لست LLM لكنني أُجيب بدقة.\n• ✅ أفهم سياقك: رصيدك، KYC، طلباتك المعلقة.\n• ✅ أعرف الصفحة التي تتصفحها.\n• ✅ أتسامح مع الأخطاء الإملائية واللهجات.\n• ❌ لا أفهم أسئلة معقدة جداً — راسل الدعم البشري."
  },
  {
    patterns: ["كم رصيدي", "رصيدي", "الرصيد", "كم عندي", "كم في حسابي", "قيمة محفظتي", "كم فلوسي", "الرصيد الحالي"],
    dynamic: "balance",
    response: ""
  },
  {
    patterns: ["حالة KYC", "هل أنا موثق", "هل حسابي موثق", "وضع التوثيق", "KYC"],
    dynamic: "kyc",
    response: ""
  },
  {
    patterns: ["هل عندي طلبات معلقة", "طلبات معلقة", "طلباتي المعلقة", "في انتظار", "قيد المراجعة"],
    dynamic: "pending",
    response: ""
  },
  {
    patterns: ["آخر طلب", "أخر طلب", "آخر عملية", "طلبي الأخير", "أحدث طلب"],
    dynamic: "lastrequest",
    response: ""
  },
  {
    patterns: ["مساعدة في هذه الصفحة", "ماذا أفعل هنا", "ماذا في هذه الصفحة", "ساعدني في الصفحة"],
    dynamic: "pagehelp",
    response: ""
  },
  {
    patterns: ["كيف أستخدم المنصة", "دليل الاستخدام", "شرح المنصة", "ما هي الأقسام", "صفحات المنصة", "دليل سريع"],
    response: "🗺️ **دليل سريع:**\n\n• 🏠 الرئيسية — لوحة تحكم بالأداء\n• 💼 المحفظة — استثماراتك + كشف PDF\n• 📋 العمليات — طلباتك وحالاتها\n• 🔔 الإشعارات — التنبيهات\n• ⚙️ الحساب — بياناتك، KYC، بنكك، أمان\n\n**إجراءات سريعة:**\n• 💰 إيداع / 💸 سحب\n• 📊 كشف PDF\n• 📈 حاسبة العائد"
  },
  {
    patterns: ["كيف أرى طلباتي", "طلباتي", "سجل الطلبات", "عملياتي"],
    response: "📋 **لطلباتك:**\n1. اضغط 'العمليات' في الشريط السفلي\n2. تبويبات: الكل / معلقة / معتمدة / مرفوضة\n3. اضغط أي طلب لتفاصيله الكاملة\n\n💡 كل طلب: `REQ-YYYYMMDD-XXXX`"
  },
  {
    patterns: ["رقم حسابي", "رقم المستثمر", "معرفي", "رقم العضوية"],
    response: "🆔 **رقم حسابك:**\n\nيظهر في صفحة 'العمليات' (بطاقة خضراء أعلى الصفحة) بصيغة `INV-XXXX`.\n\n💡 استخدمه عند التواصل مع الدعم لتسريع الرد."
  },
  {
    patterns: ["كيف أطلع تقرير", "كشف PDF", "تقرير مفصل", "كشف شامل"],
    response: "📄 **لتحميل كشف PDF:**\n1. اذهب إلى 'المحفظة'\n2. اضغط زر 'كشف PDF'\n3. اضغط 'طباعة / حفظ PDF' → 'حفظ كـ PDF'\n\n📋 يشمل: رأس المال، الأرباح، التوزيعات، الطلبات، ROI.\n\n💡 يحمل ترويسة رسمية ورقم المستثمر."
  },
  {
    patterns: ["كيف أضيف حساب بنكي", "إضافة بنك", "حساب بنكي جديد"],
    response: "🏦 **لإضافة حساب بنكي:**\n1. 'الحساب' → 'الحسابات البنكية'\n2. اضغط '+ إضافة حساب'\n3. أدخل: اسم البنك + اسم صاحب الحساب + IBAN\n4. احفظ\n\n⚠️ **للسحب:** اسم صاحب الحساب يجب أن يطابق اسمك المسجل."
  },
  {
    patterns: ["كيف أحذف حساب بنكي", "حذف بنك", "إزالة حساب"],
    response: "لإزالة حساب بنكي من الاستخدام، افتح 'الملف الشخصي' ثم قسم الحسابات البنكية، واختر إجراء الأرشفة إذا كان ظاهراً للحساب. الأرشفة لا تعني حذف السجل نهائياً. لا يمكنني تأكيد ظهور زر أو شرط إضافي دون مراجعة الشاشة الفعلية."
  },
  {
    patterns: ["كيف أغير صورتي", "الصورة الشخصية", "الأفاتار"],
    response: "📸 **لتغيير صورتك:**\n1. 'الحساب' → 'المعلومات الشخصية'\n2. اضغط على دائرتك الرمزية\n3. اختر صورة من جهازك\n\n✅ تظهر فوراً في الملف، الشريط، والرسائل."
  },
  {
    patterns: ["كيف أنسخ الآيبان", "نسخ الآيبان", "نسخ العنوان"],
    response: "📋 **للنسخ:**\n\n**الآيبان (بنكي):** صفحة 'الإيداع' → بنكي → اختر البنك → أيقونة نسخ.\n\n**العنوان (كريبتو):** صفحة 'الإيداع' → كريبتو → اختر العملة → نسخ.\n\n✅ الزر يعرض '✓ تم النسخ' لثانية ونصف."
  },
  {
    patterns: ["كيف ألغي طلبي", "إلغاء طلب", "إلغاء سحب", "إلغاء إيداع"],
    response: "❌ **لإلغاء طلب:**\n1. 'العمليات'\n2. ابحث عن الطلب المعلق (تبويب 'معلقة')\n3. اضغط زر 'إلغاء' (أصفر)\n4. أكد\n\n⚠️ لا يمكن الإلغاء بعد الموافقة.\n\n💡 لطلب معتمد: راسل الدعم فوراً."
  },
  {
    patterns: ["تعديل طلب", "أغير المبلغ", "تصحيح طلب"],
    response: "✏️ **لتعديل:**\n1. 'العمليات' → ابحث عن الطلب\n2. إن كان معلقاً → اضغط 'إلغاء'\n3. أنشئ طلباً جديداً بالمبلغ الصحيح\n\n⚠️ الطلب المعتمد: راسل الدعم."
  },
  {
    patterns: ["كيف أحسب العائد", "حاسبة العائد", "توقع الأرباح", "محاكاة"],
    response: "🧮 **حاسبة العائد:**\n1. 'الحساب' → 'حاسبة العائد'\n2. أدخل: المبلغ + الفترة + النسبة\n3. اضغط 'احسب'\n\n📊 4 سيناريوهات: متحفظ (5%) / متوسط (8%) / متفائل (12%) / سلبي (-20%).\n\n⚠️ تقديرية فقط."
  },
  {
    patterns: ["كيف تعمل المحفظة", "ما هي المحفظة", "المحفظة الرئيسية"],
    response: "💼 **محفظتك:**\n\n**تتكون من:**\n• رأس المال (المبلغ الأصلي)\n• الأرباح المتراكمة\n• NAV (القيمة الحالية)\n\n**يمكنك:** رؤية الأداء (ROI/MOIC/IRR)، تحميل PDF، طلب سحب.\n\n**يديرها:** فريق الدعم — المنصة أداة إدارية، وليست تداول."
  },
  {
    patterns: ["ما التوزيع القادم", "التوزيع القادم", "متى الأرباح القادمة"],
    response: "لا أرى في سياق حسابك الحالي تاريخ توزيع قادم مؤكداً. راجع سجل التوزيعات في صفحة 'التوزيعات' أو لوحة التحكم إذا كانت تعرض موعداً محدداً. لا أستنتج موعداً أو مبلغاً مستقبلياً من دون سجل معتمد."
  },
  {
    patterns: ["تسجيل خروج", "خروج من حسابي", "logout", "الخروج"],
    response: "🚪 **لتسجيل الخروج:**\n• من 'الحساب' → اضغط أيقونة خروج.\n\n🔒 **بعد الخروج:** جلسات الأجهزة الأخرى تبقى — أنهها من 'الحساب → الجلسات' إن أردت."
  },
  {
    patterns: ["هل يوجد تطبيق", "تطبيق جوال", "PWA", "أثبت التطبيق"],
    response: "📱 **تثبيت المنصة كتطبيق (PWA):**\n\n**iPhone:** Safari → مشاركة → 'إضافة إلى الشاشة الرئيسية'\n**Android:** Chrome → قائمة ⋮ → 'تثبيت التطبيق'\n\n✅ بدون App Store."
  },
  {
    patterns: ["كيف أحافظ على أمان حسابي", "أمان الحساب", "حماية الحساب"],
    response: "🛡️ **نصائح الأمان:**\n\n**افعل:**\n• ✅ فعّل 2FA\n• ✅ غيّر كلمة المرور دورياً\n• ✅ راجع 'الجلسات النشطة'\n\n**لا تفعل:**\n• ❌ لا تشارك كلمة المرور\n• ❌ لا تشارك رمز 2FA (الدعم لا يحتاجه)\n• ❌ لا تحوّل خارج المنصة"
  },
  {
    patterns: ["نسيت كلمة المرور وما أقدر أدخل", "مقفول حسابي", "مشكلة تسجيل الدخول"],
    response: "🔐 **مشاكل الدخول:** استخدم خيار استعادة كلمة المرور إذا كان ظاهراً في صفحة الدخول. إذا ظهرت رسالة قفل أو محاولات كثيرة، التزم بالتعليمات والمدة المعروضة في الرسالة نفسها. لا ترسل كلمة المرور أو رمز 2FA للدعم."
  },
  {
    patterns: ["آخر النشاطات", "سجل النشاطات", "الحركات", "ماذا حصل في حسابي"],
    response: "📊 **لرؤية آخر نشاطاتك:**\n• **لوحة التحكم:** بطاقة 'آخر النشاطات'\n• **العمليات:** القائمة الكاملة\n• **المحفظة:** سجل التوزيعات\n\n💡 للتنزيل الكامل: 'المحفظة' → 'كشف PDF'."
  },
  {
    patterns: ["ما هو NAV", "NAV", "صافي الأصول"],
    response: "📊 **NAV (صافي قيمة الأصول):** هو الرقم الذي تعرضه المنصة لقيمة المحفظة وفق السجل المالي المعتمد. قد يختلف عن الرصيد المتاح للسحب إذا كانت هناك مبالغ محجوزة لطلبات قائمة. اعتمد الأرقام الظاهرة في صفحة المحفظة، ولا تفترض فترة تحديث ثابتة ما لم تعرضها الواجهة."
  },
  {
    patterns: ["الفرق بين NAV والرصيد", "NAV vs balance", "NAV والرصيد"],
    response: "💡 **الفرق:**\n\n**NAV:** إجمالي كل ما تملكه.\n**الرصيد المتاح:** NAV − الطلبات المعلقة.\n\n**مثال:**\n• NAV = 1,000\n• طلب سحب معلق = 200\n• المتاح = 800"
  },
  {
    patterns: ["ملخص المدير", "ملخص المنصة", "حالة المنصة", "إحصائيات المدير", "كم مستثمر نشط"],
    dynamic: "managerOverview",
    response: "",
  },
  {
    patterns: ["ما الذي يحتاج مراجعة", "الطلبات المعلقة للمدير", "كم طلب معلق", "المهام المعلقة", "ما المطلوب مني كمدير"],
    dynamic: "managerPending",
    response: "",
  },
  {
    patterns: ["كم الساعة", "الوقت الآن", "وقت المنصة", "التوقيت الحالي", "الساعة الآن"],
    dynamic: "platformTime",
    response: "",
  }
];

function getMessageDisplayText(message: Message, isEnglish: boolean): string {
  if (message.role !== "ai" || !isEnglish) return message.text;
  if (message.text === INITIAL_MESSAGE.text) {
    return "Hello! I am the InvestorDesk platform assistant. How can I help you today?\nYou can ask me about withdrawals, deposits, profits, KYC, security, or contacting the support team.";
  }
  const savedReply = knowledgeBase.find((item) => item.response === message.text);
  if (savedReply) return getEnglishAssistantResponse(savedReply.patterns, message.text);
  if (/[\u0600-\u06ff]/.test(message.text)) {
    return "This saved reply was created before English localization. Please ask the same question again to receive the current English response.";
  }
  return message.text;
}

// ═══════════════════════════════════════════════════════
// 🧠 محرك البحث العربي الذكي (Fuzzy Matcher)
// ═══════════════════════════════════════════════════════

function normalizeArabic(text: string): string {
  return text
    .toLowerCase()
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[\u064B-\u065F]/g, "")
    .replace(/[^\w\s\u0600-\u06FF]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function levenshtein(a: string, b: string): number {
  const m = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
  for (let i = 0; i <= a.length; i++) m[i][0] = i;
  for (let j = 0; j <= b.length; j++) m[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + cost);
    }
  }
  return m[a.length][b.length];
}

const STOP_WORDS = new Set([
  "من", "في", "علي", "الي", "عن", "كيف", "لماذا", "هل", "ما", "هو", "هي",
  "انا", "انت", "نحن", "هذا", "هذه", "ذلك", "يمكن", "اريد", "ابغي", "ابغا",
  "لو", "سمحت", "بس", "ان", "كان", "مع", "و", "او", "ثم", "لكن", "ايش", "وش", "ليش"
]);

function getWords(text: string): string[] {
  return normalizeArabic(text).split(" ").filter((w) => w.length > 1 && !STOP_WORDS.has(w));
}

function wordMatches(word: string, patternWord: string): boolean {
  if (word === patternWord) return true;
  if (patternWord.length >= 4 && word.length >= 4) {
    const dist = levenshtein(word, patternWord);
    if (dist <= 1 || (patternWord.length > 6 && dist <= 2)) return true;
  }
  if (word.length >= 3 && patternWord.length >= 3) {
    const shorter = word.length <= patternWord.length ? word : patternWord;
    const longer = word.length <= patternWord.length ? patternWord : word;
    const ratio = shorter.length / longer.length;
    if (ratio >= 0.66 && longer.startsWith(shorter)) return true;
  }
  return false;
}

function calculateScore(userText: string, patterns: string[]): number {
  const userWords = getWords(userText);
  const normUser = normalizeArabic(userText);
  let maxScore = 0;

  for (const pattern of patterns) {
    const normPattern = normalizeArabic(pattern);
    const patternWords = getWords(pattern);

    // تطابق شبه تام (بعد التطبيع)
    if (normPattern.length > 3 && normUser.includes(normPattern)) {
      return 1000 + normPattern.length;
    }

    // مطابقة الكلمات مع تسامح الأخطاء
    let matched = 0;
    let score = 0;
    for (const pw of patternWords) {
      if (userWords.some((uw) => wordMatches(uw, pw))) {
        matched++;
        score += pw.length;
      }
    }

    if (patternWords.length > 0 && matched === patternWords.length) {
      score += 200; // مكافأة كبيرة عند مطابقة كل الكلمات
    } else if (matched > 0) {
      score -= (patternWords.length - matched) * 15; // خصم عند نقص
    }

    if (score > maxScore) maxScore = score;
  }
  return maxScore;
}

const INITIAL_MESSAGE: Message = {
  role: "ai",
  text: "مرحباً! أنا المساعد الذكي لمنصة InvestorDesk. كيف يمكنني مساعدتك اليوم؟\nيمكنك سؤالي عن: السحب، الإيداع، الأرباح، KYC، الأمان، أو التواصل مع فريق الدعم.",
  time: Date.now(),
};

export function AIChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [dragPos, setDragPos] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0 });
  const hasDraggedRef = useRef(false);
  const [messages, setMessages] = useState<Message[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [userCtx, setUserCtx] = useState<UserContext | null>(null);
  const [serverOffsetMs, setServerOffsetMs] = useState(0);
  const [loadedHistoryScope, setLoadedHistoryScope] = useState<string | null>(null);
  const pathname = usePathname();
  const { format: money } = useCurrency();
  const { language } = usePreferences();
  const isEnglish = language === "en";
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  // Load and save chat history per authenticated account; never share a browser-wide history key.
  useEffect(() => {
    const scope = userCtx?.chatScope;
    if (!scope) return;
    let nextMessages: Message[] = [{ ...INITIAL_MESSAGE, time: Date.now() }];
    try {
      const saved = localStorage.getItem(`ai_chat_history_v1:${scope}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0 && parsed.every((item) =>
          item && (item.role === "user" || item.role === "ai") && typeof item.text === "string"
        )) {
          nextMessages = parsed.slice(-100);
        }
      }
    } catch {}
    setMessages(nextMessages);
    setLoadedHistoryScope(scope);
  }, [userCtx?.chatScope]);

  useEffect(() => {
    const scope = userCtx?.chatScope;
    if (!scope || loadedHistoryScope !== scope) return;
    try {
      localStorage.setItem(`ai_chat_history_v1:${scope}`, JSON.stringify(messages.slice(-100)));
    } catch {}
  }, [messages, loadedHistoryScope, userCtx?.chatScope]);

  // Role-scoped assistant context: investors receive only their own data;
  // managers receive aggregate work queues, not private investor records.
  useEffect(() => {
    let cancelled = false;
    fetch("/api/assistant/context", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        setUserCtx({
          role: data.role === "manager" ? "manager" : "investor",
          name: data.name || (data.role === "manager" ? "المدير" : "المستثمر"),
          balance: Number(data.investor?.balance || 0),
          capital: Number(data.investor?.capital || 0),
          totalProfits: Number(data.investor?.totalProfits || 0),
          kycStatus: data.kycStatus || "not_required",
          page: pathname || "/",
          pendingCount: Number(data.pendingCount || data.managerCounts?.pendingRequests || 0),
          lastRequestType: data.lastRequestType || null,
          lastRequestStatus: data.lastRequestStatus || null,
          managerCounts: data.managerCounts,
          platformLocalTime: data.platformLocalTime,
          serverTime: data.serverTime,
          pageSections: data.pageSections,
          pageCatalog: data.pageCatalog,
          pageCatalogEnglish: data.pageCatalogEnglish,
          pageSectionsEnglish: data.pageSectionsEnglish,
          sharedControls: data.sharedControls,
          sharedControlsEnglish: data.sharedControlsEnglish,
          contextStatus: data.contextStatus === "live" ? "live" : "unavailable",
          chatScope: data.chatScope,
        });
        const serverMillis = Date.parse(data.serverTime || "");
        if (Number.isFinite(serverMillis)) setServerOffsetMs(serverMillis - Date.now());
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [pathname]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userText = input.trim();
    const messageTime = Date.now() + serverOffsetMs;
    setMessages((prev) => [...prev, { role: "user", text: userText, time: messageTime }]);
    setInput("");
    setIsTyping(true);

    // محاكاة سرعة رد المساعد الذكي
    setTimeout(() => {
      const matchingQuestion = isEnglish ? normalizeEnglishAssistantQuestion(userText) : userText;
      let aiResponse = userCtx ? catalogAnswer(userText, userCtx, language) : "";
      const hasCatalogAnswer = Boolean(aiResponse);
      let bestScore = 0;
      let matchedItem: any = null;

      // Prefer the source-indexed page/action catalogue over legacy static answers.
      if (!aiResponse) for (const item of knowledgeBase) {
        const score = calculateScore(matchingQuestion, item.patterns);
        if (score > bestScore) {
          bestScore = score;
          matchedItem = item;
        }
      }

      if (!aiResponse && matchedItem) {
        if (matchedItem.dynamic && userCtx) {
          aiResponse = buildDynamicResponse(matchedItem.dynamic, userCtx, money, language);
        } else {
          aiResponse = isEnglish ? getEnglishAssistantResponse(matchedItem.patterns, matchedItem.response) : matchedItem.response;
        }
      }

      // الحد الأدنى للثقة (أقل من ذلك = لم أفهم)
      if (bestScore < 25 && !hasCatalogAnswer) {
        aiResponse = "";
      }

      // 2. الرد الافتراضي إذا لم يتم العثور على تطابق
      if (!aiResponse) {
        aiResponse = isEnglish
          ? "That is a good question! 🎯\n\nI'm here to help, but I need a little more detail to answer accurately.\n\n💡 You can ask me about:\n- 💰 Deposits and withdrawals (limits, processing, and fees)\n- 📊 Profits and performance metrics (ROI, IRR, MOIC)\n- 🛡️ Security, KYC, and two-factor authentication\n- 💱 Currencies and exchange rates\n- ⚙️ Account and request management\n\n🚀 For anything else, the human support team is available through **Messages**. Please feel free to ask."
          : "سؤال يستحق التوقف عنده! 🎯\n\nأنا هنا لخدمتك، لكن هذا الاستفسار يحتاج تفصيلاً أكثر حتى أُجيبك بدقة. والقاعدة الذهبية: \"السؤال الجيد نصف الإجابة\".\n\n💡 اسألني عن:\n• 💰 السحب والإيداع (الحدود، المدة، الرسوم)\n• 📊 الأرباح والمؤشرات (ROI، IRR، MOIC)\n• 🛡️ الأمان و KYC والمصادقة الثنائية\n• 💱 العملات وأسعار الصرف\n• ⚙️ إدارة الحساب والطلبات\n\n🚀 وأي استفسار آخر — فريق الدعم البشري جاهز لخدمتك في صفحة 'الرسائل'. نحن هنا لدعمك، ولا تتردد أبداً في السؤال.";
      }


      setMessages((prev) => [...prev, { role: "ai", text: aiResponse, time: Date.now() + serverOffsetMs }]);
      setIsTyping(false);
    }, 800);
  };

  return (
    <>
      <button
        onPointerDown={(e) => {
          if (isOpen) return;
          setIsDragging(true);
          hasDraggedRef.current = false;
          dragStartRef.current = {
            x: e.clientX - dragPos.x,
            y: e.clientY - dragPos.y,
          };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!isDragging) return;
          const newX = e.clientX - dragStartRef.current.x;
          const newY = e.clientY - dragStartRef.current.y;
          if (Math.abs(newX - dragPos.x) > 3 || Math.abs(newY - dragPos.y) > 3) {
            hasDraggedRef.current = true;
          }
          setDragPos({ x: newX, y: newY });
        }}
        onPointerUp={(e) => {
          setIsDragging(false);
          e.currentTarget.releasePointerCapture(e.pointerId);
          if (!hasDraggedRef.current) setIsOpen(true);
        }}
        style={{ transform: `translate(${dragPos.x}px, ${dragPos.y}px)` }}
        className={`sorouh-ai-launcher fixed right-4 z-[45] rounded-full bg-brand-600 p-4 text-on-brand shadow-2xl transition-colors hover:bg-brand-700 ${isDragging ? 'cursor-grabbing scale-110' : 'cursor-grab hover:scale-105'} touch-none`}
        aria-label={isEnglish ? "AI Assistant" : "المساعد الذكي"}
      >
        <Sparkles className="h-6 w-6 pointer-events-none" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-end justify-end bg-overlay/30 p-4 backdrop-blur-sm sm:items-center sm:justify-center">
          <div className="flex h-[85dvh] max-h-[600px] w-full max-w-md flex-col overflow-hidden rounded-2xl bg-surface shadow-2xl animate-in slide-in-from-bottom-5 mb-16 sm:mb-0">
            <div className="flex items-center justify-between bg-brand-600 p-4 text-on-brand">
              <div className="flex items-center gap-3">
                <div className="rounded-full bg-on-brand/20 p-2"><Bot className="h-5 w-5" /></div>
                <div>
                  <p className="font-bold">{isEnglish ? "AI Assistant" : "المساعد الذكي"}</p>
                  <p className="text-xs text-on-brand/85">{isEnglish ? "Platform page and control guide" : "دليل صفحات المنصة وأزرارها"}</p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => {
                    if (confirm(isEnglish ? "Clear the entire conversation?" : "مسح كل المحادثة؟")) {
                      setMessages([{ ...INITIAL_MESSAGE, time: Date.now() }]);
                      try {
                        const scope = userCtx?.chatScope;
                        if (scope) localStorage.removeItem(`ai_chat_history_v1:${scope}`);
                      } catch {}
                    }
                  }}
                  className="rounded-lg p-1 hover:bg-on-brand/20"
                  title={isEnglish ? "Clear conversation" : "مسح المحادثة"}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
                <button onClick={() => setIsOpen(false)} className="rounded-lg p-1 hover:bg-on-brand/20"><X className="h-5 w-5" /></button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto bg-surface-muted p-4 space-y-4">
              {messages.map((m, i) => (
                <div key={i} className={cn("flex flex-col", m.role === "user" ? "items-end" : "items-start")}>
                  <div className={cn(
                    "max-w-[85%] rounded-2xl px-4 py-2.5 text-sm shadow-sm whitespace-pre-wrap",
                    m.role === "user"
                      ? "bg-brand-600 text-on-brand rounded-tr-sm"
                      : "bg-surface border border-line text-ink rounded-tl-sm"
                  )}>
                    {getMessageDisplayText(m, isEnglish)}
                  </div>
                  <div className={cn("flex items-center gap-2 mt-1 px-1", m.role === "user" ? "flex-row-reverse" : "")}>
                    {m.time && (
                      <span className="text-[9px] text-ink-muted">
                        {new Date(m.time).toLocaleTimeString(isEnglish ? "en-US" : "ar-YE", { timeZone: "Asia/Aden", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false })}
                      </span>
                    )}
                    {m.role === "ai" && (
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(getMessageDisplayText(m, isEnglish));
                          setCopiedId(i);
                          setTimeout(() => setCopiedId(null), 1500);
                        }}
                        className="text-[9px] text-ink-muted hover:text-brand-500 flex items-center gap-0.5 transition"
                        title={isEnglish ? "Copy" : "نسخ"}
                      >
                        {copiedId === i ? <><Check className="h-2.5 w-2.5" /> {isEnglish ? "Done" : "تم"}</> : <><Copy className="h-2.5 w-2.5" /> {isEnglish ? "Copy" : "نسخ"}</>}
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {isTyping && (
                <div className="flex justify-start">
                  <div className="bg-surface border border-line rounded-2xl px-4 py-3 shadow-sm rounded-tl-sm">
                    <Loader2 className="h-4 w-4 animate-spin text-brand-500" />
                  </div>
                </div>
              )}
              <div ref={endRef} />
            </div>

            {messages.length <= 1 && (
              <div className="px-3 pt-2 pb-1 flex flex-wrap gap-1.5 border-t border-line bg-surface">
                {[{ query: "كيف أسحب؟", label: isEnglish ? "How do I withdraw?" : "كيف أسحب؟" }, { query: "كيف أودع؟", label: isEnglish ? "How do I deposit?" : "كيف أودع؟" }, { query: "ما هو KYC؟", label: "What is KYC?" }, { query: "كم رصيدي؟", label: isEnglish ? "What is my balance?" : "كم رصيدي؟" }, { query: "ما هي الرسوم؟", label: isEnglish ? "What are the fees?" : "ما هي الرسوم؟" }].map(({ query, label }) => (
                  <button
                    key={query}
                    onClick={() => setInput(query)}
                    className="text-[11px] px-2.5 py-1 rounded-full bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-500/30 hover:bg-brand-500/20 transition"
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}

            <form onSubmit={handleSend} className="border-t border-line bg-surface p-3">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={isEnglish ? "Type your question clearly..." : "اكتب سؤالك بوضوح..."}
                  autoFocus
                  className="flex-1 rounded-full border-2 border-brand-500/40 bg-brand-500/5 px-4 py-3 text-sm text-ink placeholder:text-ink-muted focus:border-brand-500 focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                />
                <Button type="submit" disabled={!input.trim() || isTyping} className="h-11 w-11 shrink-0 rounded-full bg-brand-600 p-0 text-on-brand hover:bg-brand-700 disabled:opacity-50">
                  <Send className="h-5 w-5" />
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}