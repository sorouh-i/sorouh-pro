export const dynamic = "force-dynamic";
export const revalidate = 0;

import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { readDbStrict } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { getUserPermissions, hasPermission } from "@/lib/permissions";
import { getAssistantPages, getAssistantSharedControls } from "@/lib/assistant/page-catalog";
import { localizeAssistantValue } from "@/lib/assistant/i18n";

function localizeSections<T>(sections: T): T { return localizeAssistantValue(sections); }

const MANAGER_SECTIONS = [
  { title: "لوحة المدير", path: "/app/dashboard", description: "ملخص حالة المنصة والمؤشرات والإجراءات الإدارية." },
  { title: "طلبات الموافقة", path: "/app/approvals", description: "مراجعة طلبات الإيداع والسحب واتخاذ القرار وفق الصلاحيات." },
  { title: "المستثمرون", path: "/app/investors", description: "عرض ملفات المستثمرين وإدارة حالاتهم وبياناتهم." },
  { title: "توثيق الهوية KYC", path: "/app/kyc", description: "مراجعة مستندات الهوية وقبولها أو رفضها مع سبب واضح." },
  { title: "الأرباح", path: "/app/profits", description: "إدارة تسجيل الأرباح والتوزيعات للمستثمرين." },
  { title: "الحسابات البنكية للشركة", path: "/app/bank-accounts", description: "إدارة حسابات الاستلام البنكية وحالتها." },
  { title: "المستندات", path: "/app/documents", description: "إدارة المستندات ومشاركتها مع المستثمرين." },
  { title: "الرسائل", path: "/app/messages", description: "التواصل مع المستثمرين ومتابعة الرسائل." },
  { title: "التقارير", path: "/app/reports", description: "عرض التقارير المتاحة وتصديرها." },
  { title: "الحركات المالية", path: "/app/transactions", description: "مراجعة سجل الحركات المالية المسجلة." },
  { title: "سجل التدقيق", path: "/app/audit-log", description: "مراجعة سجل الإجراءات الإدارية والتغييرات." },
  { title: "الإعدادات", path: "/app/settings", description: "إدارة تفضيلات الواجهة والإشعارات وإعدادات الحساب المتاحة." },
];

const INVESTOR_SECTIONS = [
  { title: "لوحة المستثمر", path: "/portal/dashboard", description: "ملخص المحفظة والحالة والإجراءات السريعة." },
  { title: "الإيداع", path: "/portal/deposit", description: "عرض طرق الإيداع المتاحة وإرسال طلب إيداع." },
  { title: "السحب", path: "/portal/withdraw", description: "تقديم طلب سحب وفق الرصيد المتاح ومتطلبات الحساب." },
  { title: "الطلبات", path: "/portal/requests", description: "متابعة حالات طلباتك وتفاصيل القرارات." },
  { title: "المحفظة", path: "/portal/portfolio", description: "عرض رأس المال والرصيد والأرباح والمؤشرات المتاحة." },
  { title: "التوزيعات", path: "/portal/distributions", description: "مراجعة سجل التوزيعات المسجلة." },
  { title: "الإشعارات", path: "/portal/notifications", description: "عرض التنبيهات وتحديدها كمقروءة." },
  { title: "الملف الشخصي", path: "/portal/profile", description: "إدارة البيانات الشخصية والتوثيق وإعدادات الأمان المتاحة." },
  { title: "الرسائل", path: "/portal/messages", description: "التواصل مع فريق الدعم." },
  { title: "المستندات", path: "/portal/documents", description: "عرض المستندات التي تمت مشاركتها مع حسابك." },
  { title: "حاسبة العائد", path: "/portal/calculator", description: "إنشاء سيناريوهات حسابية تقديرية وليست ضمانًا للعائد." },
];

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const permissions = await getUserPermissions(user);
  if (!permissions.dashboard?.access && !permissions.messages?.access && !permissions.settings?.access) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  let db: any = null;
  try {
    db = await readDbStrict();
  } catch (error) {
    // Keep the source-indexed help available even when live database context is unavailable.
    console.error("[assistant/context] Database read failed:", error);
  }

  const serverTime = new Date();
  const chatScope = createHash("sha256")
    .update(`${user.role}:${String(user.email || "").trim().toLowerCase()}`)
    .digest("hex")
    .slice(0, 24);
  const common = {
    chatScope,
    role: user.role,
    name: user.name || (user.role === "manager" ? "المدير" : "المستثمر"),
    pageSections: user.role === "manager" ? MANAGER_SECTIONS.filter((section) => { const path = section.path; const module = path.includes("approvals") ? "requests" : path.includes("investors") ? "investors" : path.includes("kyc") ? "kyc" : path.includes("profits") ? "profits" : path.includes("bank-accounts") ? "bankAccounts" : path.includes("documents") ? "documents" : path.includes("messages") ? "messages" : path.includes("reports") ? "reports" : path.includes("transactions") ? "transactions" : path.includes("audit-log") ? "auditLog" : path.includes("settings") ? "settings" : "dashboard"; return permissions[module]?.access === true; }) : INVESTOR_SECTIONS,
    pageCatalog: getAssistantPages(user.role),
    pageCatalogEnglish: getAssistantPages(user.role, "en"),
    sharedControlsEnglish: localizeAssistantValue(getAssistantSharedControls(user.role)),
    pageSectionsEnglish: localizeSections(user.role === "manager" ? MANAGER_SECTIONS.filter((section) => { const path = section.path; const module = path.includes("approvals") ? "requests" : path.includes("investors") ? "investors" : path.includes("kyc") ? "kyc" : path.includes("profits") ? "profits" : path.includes("bank-accounts") ? "bankAccounts" : path.includes("documents") ? "documents" : path.includes("messages") ? "messages" : path.includes("reports") ? "reports" : path.includes("transactions") ? "transactions" : path.includes("audit-log") ? "auditLog" : path.includes("settings") ? "settings" : "dashboard"; return permissions[module]?.access === true; }) : INVESTOR_SECTIONS),
    sharedControls: getAssistantSharedControls(user.role),
    contextStatus: db ? "live" : "unavailable",
    serverTime: serverTime.toISOString(),
    platformTimeZone: "Asia/Aden",
    platformLocalTime: new Intl.DateTimeFormat("ar-YE", {
      timeZone: "Asia/Aden", dateStyle: "full", timeStyle: "medium", hour12: false,
    }).format(serverTime),
  };

  if (!db) {
    return NextResponse.json({
      ...common,
      dataUnavailable: true,
      contextMessage: "فهرس الصفحات والإجراءات متاح، لكن تعذر تحميل الأرقام والبيانات الحية مؤقتًا.",
    }, { headers: { "Cache-Control": "no-store" } });
  }

  if (user.role === "manager") {
    const pendingRequests = permissions.requests?.view ? (db.requests || []).filter((item: any) => item.status === "pending").length : undefined;
    const pendingInvestors = permissions.investors?.view ? (db.pendingSignups || []).length : undefined;
    const pendingKyc = permissions.kyc?.view ? (db.kycDocuments || []).filter((item: any) => item.status === "pending").length : undefined;
    const activeInvestors = permissions.investors?.view ? (db.investors || []).filter((item: any) => item.status !== "suspended" && !item.archivedAt).length : undefined;
    const unreadMessages = permissions.messages?.view ? (db.messages || []).filter((item: any) => item.senderRole === "investor" && !item.readByManager).length : undefined;
    return NextResponse.json({
      ...common,
      role: "manager",
      managerCounts: { pendingRequests, pendingInvestors, pendingKyc, activeInvestors, unreadMessages },
    }, { headers: { "Cache-Control": "no-store" } });
  }

  if (!(await hasPermission(user, "dashboard", "view"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const email = String(user.email || "").trim().toLowerCase();
  const investor = (db.investors || []).find((item: any) => String(item.email || "").trim().toLowerCase() === email);
  if (!investor) return NextResponse.json({ error: "Investor not found" }, { status: 404 });
  if (investor.status === "suspended") {
    return NextResponse.json({ error: "suspended", reason: investor.suspensionReason || "تم تعليق الحساب." }, { status: 403 });
  }

  const requests = (db.requests || []).filter((item: any) => item.investorId === investor.id);
  const profits = (db.profits || []).filter((item: any) => item.investorId === investor.id);
  const pendingCount = requests.filter((item: any) => item.status === "pending").length;
  const lastRequest = requests.length ? requests[requests.length - 1] : null;
  const capital = Number(investor.capital || 0);
  const balance = Number(investor.balance || 0);
  const totalProfits = profits.reduce((sum: number, item: any) => sum + Number(item.amount || 0), 0);

  return NextResponse.json({
    ...common,
    role: "investor",
    investor: { name: investor.name || common.name, capital, balance, totalProfits },
    kycStatus: investor.kycStatus || "not_required",
    pendingCount,
    lastRequestType: lastRequest?.type || null,
    lastRequestStatus: lastRequest?.status || null,
  }, { headers: { "Cache-Control": "no-store" } });
}
