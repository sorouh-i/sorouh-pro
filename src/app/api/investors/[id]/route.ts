export const dynamic = "force-dynamic";
export const revalidate = 0;

import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { readDb, writeDb } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";
import { appendFinancialTransaction } from "@/lib/financial-ledger";
import { paymentPresentation } from "@/lib/payment-presentation";
import { appendNotification } from "@/lib/notifications";

function publicInvestor(investor: any) {
  const safe = {
    ...investor,
    accessActivated:
      investor.accessStatus === "active" ||
      Boolean(investor.passwordHash) ||
      Boolean(investor.supabaseUserId),
  };
  if (String(safe.email || "").endsWith("@placeholder.local")) safe.email = "";
  delete safe.passwordHash;
  delete safe.supabaseUserId;
  return safe;
}

// ✅ تم إزالة شرط صلاحية "access" — كل عملية تتحقق من صلاحيتها الخاصة
async function requireManager() {
  const user = await getSessionUser();
  if (!user)
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  if (user.role !== "manager")
    return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  return { user };
}

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireManager();
  if ("error" in auth) return auth.error;
  if (!(await hasPermission(auth.user, "investors", "view")))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const db = await readDb();
  const investor = (db.investors || []).find((item: any) => item.id === id);
  if (!investor) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const profits = (db.profits || []).filter((item: any) => item.investorId === id);
  const requests = (db.requests || [])
    .filter((item: any) => item.investorId === id)
    .map((item: any) => ({
      ...item,
      payment: paymentPresentation(db, item.details || {}, investor),
    }));
  const financialTransactions = (db.financialTransactions || []).filter(
    (item: any) => item.investorId === id
  );
  const auditLog = (db.auditLog || []).filter(
    (item: any) => item.entityName === investor.name || item.entityId === id
  );

  return NextResponse.json(
    {
      investor: publicInvestor(investor),
      profits,
      requests,
      financialTransactions,
      auditLog,
      accessInvites: (db.investorAccessInvites || [])
        .filter((x: any) => x.investorId === id)
        .map((x: any) => ({
          id: x.id,
          createdAt: x.createdAt,
          expiresAt: x.expiresAt,
          duration: x.duration || "7d",
          usedAt: x.usedAt,
          revokedAt: x.revokedAt,
          publicUserId: x.publicUserId || investor.publicUserId,
        })),
    },
    { headers: { "Cache-Control": "no-store", "Content-Type": "application/json; charset=utf-8" } }
  );
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireManager();
  if ("error" in auth) return auth.error;
  if (!(await hasPermission(auth.user, "investors", "update")))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "بيانات التعديل غير صالحة" }, { status: 400 });
  }
  if (body.capital !== undefined && body.addCapital !== undefined) {
    return NextResponse.json(
      { error: "لا يمكن تعديل رأس المال وإضافة رأس مال في العملية نفسها" },
      { status: 400 }
    );
  }
  const changesCapital = body.capital !== undefined || body.addCapital !== undefined;
  if (changesCapital && !(await hasPermission(auth.user, "investors", "execute")))
    return NextResponse.json({ error: "لا تملك صلاحية تنفيذ حركات رأس المال" }, { status: 403 });
  if (typeof body.archived === "boolean" && !(await hasPermission(auth.user, "investors", "delete")))
    return NextResponse.json({ error: "لا تملك صلاحية أرشفة المستثمر" }, { status: 403 });
  const idempotencyKey = typeof body.idempotencyKey === "string" ? body.idempotencyKey.trim() : "";
  if (changesCapital && (idempotencyKey.length < 16 || idempotencyKey.length > 120)) {
    return NextResponse.json(
      { error: "مفتاح منع تكرار حركة رأس المال مطلوب وغير صالح" },
      { status: 400 }
    );
  }

  const db = await readDb();
  const investor = (db.investors || []).find((item: any) => item.id === id);
  if (!investor) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (changesCapital) {
    const source = body.addCapital !== undefined ? "capital-addition" : "capital-adjustment";
    const expectedKey = `${source}:${investor.id}:${idempotencyKey}:capital_adjustment`;
    const priorEntry = (db.financialTransactions || []).find(
      (entry: any) => entry.idempotencyKey === expectedKey
    );
    if (priorEntry)
      return NextResponse.json(
        { ok: true, duplicate: true, investor: publicInvestor(investor) },
        { headers: { "Cache-Control": "no-store" } }
      );
  }

  const now = new Date().toISOString();
  const actor = auth.user.email;
  let financialAction = "تعديل بيانات";
  let financialDetails = "تحديث من قِبل المدير";

  if (typeof body.archived === "boolean") {
    investor.archived = body.archived;
    if (body.archived) {
      investor.archivedAt = now;
      investor.status = "suspended";
    } else {
      delete investor.archivedAt;
      if (investor.status === "suspended") investor.status = "active";
    }
    db.auditLog = db.auditLog || [];
    db.auditLog.push({
      id: `AUD-${randomUUID()}`,
      timestamp: now,
      actor,
      actorRole: "manager",
      action: body.archived ? "أرشفة مستثمر" : "استعادة مستثمر من الأرشيف",
      entityId: investor.id,
      entityName: investor.name,
      details: body.archived ? "نُقل إلى الأرشيف" : "أُعيد إلى القائمة النشطة",
    });
  }

  if (typeof body.name === "string" && body.name.trim())
    investor.name = body.name.trim().slice(0, 120);

  if (typeof body.email === "string" && body.email.trim()) {
    const email = body.email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(email))
      return NextResponse.json({ error: "البريد الإلكتروني غير صالح" }, { status: 400 });
    if (email !== String(investor.email || "").toLowerCase()) {
      return NextResponse.json(
        { error: "تغيير البريد الإلكتروني موقوف مؤقتاً حتى يتم تحديثه بشكل متزامن وآمن في Supabase Auth" },
        { status: 409 }
      );
    }
  }

  if (typeof body.phone === "string")
    investor.phone = body.phone.trim().slice(0, 40) || undefined;

  if (body.capital !== undefined) {
    const newCapital = Number(body.capital);
    const oldCapital = Number(investor.capital ?? 0);
    const currentBalance = Number(investor.balance ?? 0);
    if (
      !Number.isFinite(newCapital) ||
      newCapital < 0 ||
      !Number.isFinite(oldCapital) ||
      oldCapital < 0 ||
      !Number.isFinite(currentBalance) ||
      currentBalance < 0
    ) {
      return NextResponse.json({ error: "قيمة رأس المال أو الرصيد غير صالحة" }, { status: 400 });
    }
    const diffMinor = Math.round((newCapital - oldCapital) * 100);
    const beforeMinor = Math.round(currentBalance * 100);
    const afterMinor = beforeMinor + diffMinor;
    if (
      !Number.isSafeInteger(diffMinor) ||
      !Number.isSafeInteger(beforeMinor) ||
      !Number.isSafeInteger(afterMinor) ||
      afterMinor < 0
    ) {
      return NextResponse.json(
        { error: "لا يمكن تخفيض رأس المال بما يتجاوز الرصيد المتاح أو الدقة المالية" },
        { status: 409 }
      );
    }
    if (diffMinor !== 0) {
      try {
        appendFinancialTransaction(db, {
          investorId: investor.id,
          type: "capital_adjustment",
          direction: diffMinor > 0 ? "credit" : "debit",
          amount: Math.abs(diffMinor) / 100,
          currency: "SAR",
          balanceBefore: beforeMinor / 100,
          balanceAfter: afterMinor / 100,
          source: "capital-adjustment",
          sourceId: `${investor.id}:${idempotencyKey}`,
          actorEmail: actor,
          description: "تعديل رأس المال من لوحة الإدارة",
        });
      } catch (error) {
        console.error("[investors/[id]] Capital ledger failed:", error);
        return NextResponse.json({ error: "تعذر تسجيل قيد تعديل رأس المال" }, { status: 409 });
      }
    }
    investor.capital = Math.round(newCapital * 100) / 100;
    investor.balance = afterMinor / 100;
    financialAction = "تعديل رأس المال";
    financialDetails = `رأس مال جديد: ${investor.capital.toLocaleString("en-US")} ر.س`;
  }

  if (body.addCapital !== undefined) {
    const addCapital = Number(body.addCapital);
    const currentCapital = Number(investor.capital ?? 0);
    const currentBalance = Number(investor.balance ?? 0);
    const addMinor = Math.round(addCapital * 100);
    const capitalMinor = Math.round(currentCapital * 100);
    const balanceMinor = Math.round(currentBalance * 100);
    if (
      !Number.isFinite(addCapital) ||
      addMinor <= 0 ||
      !Number.isSafeInteger(addMinor) ||
      Math.abs(addCapital * 100 - addMinor) > 0.000001 ||
      currentCapital < 0 ||
      currentBalance < 0 ||
      !Number.isSafeInteger(capitalMinor) ||
      !Number.isSafeInteger(balanceMinor) ||
      !Number.isSafeInteger(balanceMinor + addMinor) ||
      !Number.isSafeInteger(capitalMinor + addMinor)
    ) {
      return NextResponse.json({ error: "مبلغ رأس المال الإضافي غير صالح" }, { status: 400 });
    }
    try {
      appendFinancialTransaction(db, {
        investorId: investor.id,
        type: "capital_adjustment",
        direction: "credit",
        amount: addMinor / 100,
        currency: "SAR",
        balanceBefore: balanceMinor / 100,
        balanceAfter: (balanceMinor + addMinor) / 100,
        source: "capital-addition",
        sourceId: `${investor.id}:${idempotencyKey}`,
        actorEmail: actor,
        description: "إضافة رأس مال من لوحة الإدارة",
      });
    } catch (error) {
      console.error("[investors/[id]] Additional capital ledger failed:", error);
      return NextResponse.json({ error: "تعذر تسجيل قيد رأس المال الإضافي" }, { status: 409 });
    }
    investor.capital = (capitalMinor + addMinor) / 100;
    investor.balance = (balanceMinor + addMinor) / 100;
    financialAction = "إضافة رأس مال";
    financialDetails = `+${(addMinor / 100).toLocaleString("en-US")} ر.س`;
  }

  if (typeof body.status === "string" && ["active", "pending", "suspended"].includes(body.status)) {
    investor.status = body.status;
    if (body.status === "suspended") {
      investor.suspensionReason =
        typeof body.reason === "string"
          ? body.reason.trim().slice(0, 1000)
          : "تم تعليق الحساب من قِبل المدير.";
      investor.suspendedAt = now;
    } else if (body.status === "active") {
      investor.suspensionReason = undefined;
      investor.suspendedAt = undefined;
    }
    financialAction =
      body.status === "suspended"
        ? "تعليق الحساب"
        : body.status === "active"
          ? "إعادة تفعيل"
          : financialAction;
    financialDetails =
      typeof body.reason === "string" ? body.reason.trim() : financialDetails;
  }

  db.auditLog = db.auditLog || [];
  db.auditLog.push({
    id: `AUD-${randomUUID()}`,
    timestamp: now,
    actor,
    actorRole: "manager",
    action: financialAction,
    entityId: investor.id,
    entityName: investor.name,
    details: financialDetails,
  });

  if (changesCapital)
    appendNotification(db, {
      sourceId: `capital-${investor.id}-${idempotencyKey}`,
      audience: "investor",
      investorId: investor.id,
      category: "financial",
      type: "capital",
      event: "capital-updated",
      title: "تم تحديث رأس المال",
      description: financialDetails,
      href: "/portal/portfolio",
      createdAt: now,
    });

  await writeDb(db);
  return NextResponse.json(
    { ok: true, investor: publicInvestor(investor) },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireManager();
  if ("error" in auth) return auth.error;
  if (!(await hasPermission(auth.user, "investors", "delete"))) {
    return NextResponse.json({ error: "لا تملك صلاحية حذف المستثمرين" }, { status: 403 });
  }

  const { id } = await params;
  const url = new URL(req.url);
  const confirm = url.searchParams.get("confirm");
  const force = url.searchParams.get("force") === "1";

  if (confirm !== id) {
    return NextResponse.json(
      { error: "يجب تأكيد الحذف بتمرير confirm=<id> في الرابط" },
      { status: 400 }
    );
  }

  const db = await readDb();
  const investor = (db.investors || []).find((item: any) => item.id === id);
  if (!investor) {
    return NextResponse.json({ error: "المستثمر غير موجود" }, { status: 404 });
  }

  const financialCount = (db.financialTransactions || []).filter(
    (t: any) => t.investorId === id
  ).length;

  if (financialCount > 0 && !force) {
    return NextResponse.json(
      {
        error: `لا يمكن الحذف النهائي: يوجد ${financialCount} قيد مالي مرتبط بالمستثمر. استخدم الأرشفة (archived=true) أو أضف force=1 لإبقاء القيود مع إزالة ارتباطها.`,
        financialCount,
        hint: "الأرشفة تحفظ التاريخ المالي كاملًا. الحذف القسري يُبقي القيود المالية كسجلات يتيمة.",
      },
      { status: 409, headers: { "Cache-Control": "no-store" } }
    );
  }

  const pendingCount = (db.requests || []).filter(
    (r: any) => r.investorId === id && r.status === "pending"
  ).length;
  if (pendingCount > 0 && !force) {
    return NextResponse.json(
      {
        error: `يوجد ${pendingCount} طلب معلّق. عالجه أولًا أو استخدم force=1.`,
        pendingCount,
      },
      { status: 409, headers: { "Cache-Control": "no-store" } }
    );
  }

  const now = new Date().toISOString();
  const actor = auth.user.email;

  if (financialCount > 0 && force) {
    db.financialTransactions = (db.financialTransactions || []).map((t: any) =>
      t.investorId === id
        ? {
            ...t,
            investorId: "__deleted__",
            orphanedAt: now,
            originalInvestorId: id,
            originalInvestorName: investor.name,
          }
        : t
    );
  }

  db.profits = (db.profits || []).filter((p: any) => p.investorId !== id);
  db.requests = (db.requests || []).filter((r: any) => r.investorId !== id);
  db.investorAccessInvites = (db.investorAccessInvites || []).filter(
    (i: any) => i.investorId !== id
  );
  db.notifications = (db.notifications || []).filter(
    (n: any) => n.investorId !== id
  );

  db.investors = (db.investors || []).filter((item: any) => item.id !== id);

  db.auditLog = db.auditLog || [];
  db.auditLog.push({
    id: `AUD-${randomUUID()}`,
    timestamp: now,
    actor,
    actorRole: "manager",
    action: "حذف نهائي لمستثمر",
    entityId: id,
    entityName: investor.name,
    details: `البريد: ${investor.email || "—"} | حذف قسري: ${force ? "نعم" : "لا"} | قيود مالية محفوظة: ${financialCount}`,
  });

  await writeDb(db);
  return NextResponse.json(
    { ok: true, deletedId: id, orphanedFinancial: financialCount, forced: force },
    { headers: { "Cache-Control": "no-store" } }
  );
}
