import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";
import { randomUUID } from "node:crypto";
import { appendFinancialTransaction } from "@/lib/financial-ledger";
import { getRoleFromEmail } from "@/lib/auth-utils";
import { reservePublicUserId } from "@/lib/public-user-id";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "manager" || !(await hasPermission(user, "investors", "view"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const db = await readDb();
  const allInvestors = (db.investors || []).map((item: any) => {
    const safe = { ...item, accessActivated: item.accessStatus === "active" || Boolean(item.passwordHash) || Boolean(item.supabaseUserId) };
    if (String(safe.email || "").endsWith("@placeholder.local")) safe.email = "";
    delete safe.passwordHash;
    delete safe.supabaseUserId;
    return safe;
  });
  return NextResponse.json(
    {
      investors: allInvestors.filter((item: any) => !item.archived),
      archivedInvestors: allInvestors.filter((item: any) => item.archived),
      pendingSignups: (db.pendingSignups || []).map((item: any) => {
        const safe = { ...item };
        delete safe.passwordHash;
        delete safe.inviteToken;
        delete safe.inviteTokenHash;
        return safe;
      }),
    },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "manager" || !(await hasPermission(user, "investors", "create"))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim().slice(0, 120) : "";
  let email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!email) email = `investor_${Date.now()}@placeholder.local`;
  
  const phone = typeof body?.phone === "string" ? body.phone.trim().slice(0, 40) : "";
  const bankAccount = typeof body?.bankAccount === "string" ? body.bankAccount.trim() : "";
  const initialCapital = Number(body?.initialCapital ?? 0);
  const profits = Number(body?.profits ?? 0);
  const joinDate = typeof body?.joinDate === "string" ? body.joinDate : new Date().toISOString().slice(0, 10);
  const duration = typeof body?.duration === "string" ? body.duration : "monthly";
  const currency = typeof body?.currency === "string" ? body.currency : "SAR";
  const capitalMinor = Math.round(initialCapital * 100);

  if (!name) {
    return NextResponse.json({ error: "اسم المستخدم مطلوب" }, { status: 400 });
  }
  if (!Number.isFinite(initialCapital) || initialCapital < 0 || !Number.isSafeInteger(capitalMinor) || Math.abs(initialCapital * 100 - capitalMinor) > 0.000001) {
    return NextResponse.json({ error: "مبلغ الاشتراك غير صالح" }, { status: 400 });
  }

  let db;
  try { db = await readDb(); }
  catch (error) {
    console.error("[investors][POST] Database read failed:", error);
    return NextResponse.json({ error: "تعذر الاتصال بقاعدة البيانات" }, { status: 503 });
  }

  const exists = (db.investors || []).some((item: any) => String(item.email || "").trim().toLowerCase() === email) ||
    (db.pendingSignups || []).some((item: any) => String(item.email || "").trim().toLowerCase() === email) ||
    Boolean(db.managerProfiles?.[email]) || getRoleFromEmail(email) === "manager";
  if (exists) return NextResponse.json({ error: "يوجد حساب أو طلب مسجل بهذا البريد بالفعل" }, { status: 409 });

  const now = new Date().toISOString();
  const investorId = `INV-${randomUUID()}`;
  const publicUserId = reservePublicUserId(db);
  const investor = {
    id: investorId, publicUserId, name, email, phone: phone || undefined,
    bankAccount: bankAccount || undefined,
    duration, currency,
    status: "active", accessStatus: "not_activated",
    capital: capitalMinor / 100, balance: capitalMinor / 100, totalProfits: profits || 0,
    joinedAt: joinDate, lastActivity: "لم يسجل الدخول بعد", kycStatus: "not_required",
  };

  db.investors = db.investors || [];
  db.investors.push(investor);
  
  if (capitalMinor > 0) {
    try {
      appendFinancialTransaction(db, {
        investorId, type: "opening_capital", direction: "credit", amount: capitalMinor / 100,
        currency: currency, balanceBefore: 0, balanceAfter: capitalMinor / 100,
        source: "investor-create", sourceId: investorId, actorEmail: user.email,
        description: "مبلغ اشتراك افتتاحي عند إنشاء المستثمر",
      });
    } catch (error) {
      console.error("[investors][POST] Opening capital ledger failed:", error);
      return NextResponse.json({ error: "تعذر تسجيل مبلغ الاشتراك؛ لم يتم حفظ المستثمر" }, { status: 409 });
    }
  }

  db.auditLog = db.auditLog || [];
  db.auditLog.push({
    id: `AUD-${randomUUID()}`, timestamp: now, actor: user.email, actorRole: "manager",
    action: "إنشاء واعتماد مستثمر فورياً", entityId: investorId, entityName: name,
    details: `تم إنشاء الحساب الاستثماري. مبلغ الاشتراك: ${capitalMinor / 100} ${currency}. الأرباح: ${profits}.`,
  });

  try { await writeDb(db); }
  catch (error) {
    console.error("[investors][POST] Database write failed:", error);
    return NextResponse.json({ error: "تعذر حفظ المستثمر. أعد المحاولة." }, { status: 409 });
  }

  const safeInvestor = { ...investor };
  if (String(safeInvestor.email || "").endsWith("@placeholder.local")) safeInvestor.email = "";
  return NextResponse.json({ ok: true, investor: safeInvestor }, { status: 201, headers: { "Cache-Control": "no-store" } });
}
