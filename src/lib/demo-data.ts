"use client";

export type InvestorStatus = "active" | "pending" | "suspended";
export type KycStatus = "not_required" | "pending" | "verified";

export type DemoInvestor = {
  id: string;
  name: string;
  email: string;
  phone?: string;
  status: InvestorStatus;
  balance: number;
  totalProfits: number;
  joinedAt: string;
  lastActivity: string;
  kycStatus: KycStatus;
  suspensionReason?: string;
  suspendedAt?: string;
};

export type RequestType = "withdraw" | "deposit" | "inquiry" | "update";
export type RequestStatus = "pending" | "approved" | "executed" | "rejected" | "cancelled";

export type DemoRequest = {
  id: string;
  investorId: string;
  investorName: string;
  type: RequestType;
  amount?: number;
  note?: string;
  status: RequestStatus;
  createdAt: string;
  decidedAt?: string;
  rejectionReason?: string;
};

export type DemoProfit = {
  id: string;
  investorId: string;
  amount: number;
  date: string;
  note?: string;
};

export type DemoActivity = {
  id: string;
  type: "profit" | "request" | "approval" | "investor";
  text: string;
  timestamp: string;
};

export type DemoAuditEntry = {
  id: string;
  timestamp: string;
  actor: string;
  actorRole: "manager" | "system";
  action: string;
  entity: string;
  details: string;
};

export type DemoPendingSignup = {
  id: string;
  name: string;
  email: string;
  date: string;
};

export const demoInvestors: DemoInvestor[] = [
  {
    id: "INV-001",
    name: "خالد الأحمد",
    email: "khaled@example.com",
    phone: "+966501234567",
    status: "active",
    balance: 125000,
    totalProfits: 18500,
    joinedAt: "2026-03-15",
    lastActivity: "قبل ساعتين",
    kycStatus: "verified",
  },
  {
    id: "INV-002",
    name: "سارة العتيبي",
    email: "sara@example.com",
    phone: "+966502345678",
    status: "active",
    balance: 245000,
    totalProfits: 32400,
    joinedAt: "2026-02-08",
    lastActivity: "أمس",
    kycStatus: "verified",
  },
];

export const demoRequests: DemoRequest[] = [];
export const demoProfits: DemoProfit[] = [];
export const demoActivities: DemoActivity[] = [];
export const demoAuditLog: DemoAuditEntry[] = [];

export const totalFundsManaged = demoInvestors
  .filter((i) => i.status === "active")
  .reduce((sum, i) => sum + i.balance, 0);

export const totalInvestors = demoInvestors.length;
export const pendingRequestsCount = demoRequests.filter((r) => r.status === "pending").length;
export const profitsThisMonth = demoInvestors.reduce((sum, i) => sum + Math.round(i.totalProfits / 6), 0);

// ✨ تنسيق الأرقام الاحترافي (أرقام إنجليزية + رمز العملة)
export const formatSAR = (n: number) => {
  if (n === undefined || n === null) return "0 ر.س";
  const formatted = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(n);
  return `${formatted} ر.س`;
};

export const formatRelative = (iso: string) => {
  if (!iso) return "";
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "الآن";
  if (m < 60) return `قبل ${m} دقيقة`;
  const h = Math.floor(m / 60);
  if (h < 24) return `قبل ${h} ساعة`;
  const d = Math.floor(h / 24);
  return `قبل ${d} يوم`;
};

export const requestTypeLabel: Record<RequestType, string> = {
  withdraw: "سحب",
  deposit: "إيداع",
  inquiry: "استفسار",
  update: "تحديث بيانات",
};

export const requestStatusLabel: Record<RequestStatus, string> = {
  pending: "قيد المراجعة",
  approved: "تمت الموافقة",
  executed: "تم التنفيذ",
  rejected: "مرفوض",
  cancelled: "ملغى",
};

export const investorStatusLabel: Record<InvestorStatus, string> = {
  active: "نشط",
  pending: "بانتظار الانضمام",
  suspended: "معلق",
};

// ✨ دوال مساعدة للأزرار الجديدة
export const generateReferenceNo = (type: string) =>
  `${type.slice(0, 3).toUpperCase()}-${Date.now().toString().slice(-6)}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

export const formatDateLong = (iso: string) =>
  new Date(iso).toLocaleString("ar-SA", { dateStyle: "long", timeStyle: "short" });