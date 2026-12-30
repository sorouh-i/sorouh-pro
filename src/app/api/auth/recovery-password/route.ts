export const dynamic = "force-dynamic";
export const revalidate = 0;

import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";

import { createClient } from "@/lib/supabase/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { readDbStrict, mutateDb } from "@/lib/db";
import { clearSessionCookies } from "@/lib/session";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);

  const password =
    typeof body?.password === "string" ? body.password : "";

  if (password.length < 8 || password.length > 256) {
    return NextResponse.json(
      {
        error: "يجب أن تكون كلمة المرور بين 8 و256 حرفاً.",
      },
      { status: 400 }
    );
  }

  try {
    const supabase = await createClient();

    const { data, error } = await supabase.auth.getUser();

    const authUser = data.user;

    if (error || !authUser?.id || !authUser.email) {
      return NextResponse.json(
        {
          error:
            "رابط الاستعادة غير صالح أو انتهت صلاحيته. اطلب رابطاً جديداً.",
        },
        { status: 401 }
      );
    }

    if (authUser.app_metadata?.role === "manager") {
      return NextResponse.json(
        {
          error: "روابط استعادة المستثمرين لا تستخدم لحسابات المدير.",
        },
        { status: 403 }
      );
    }

    const currentDb = await readDbStrict();

    const normalizedEmail = authUser.email.trim().toLowerCase();

    const linkedInvestor = (currentDb.investors || []).find(
      (investor: any) =>
        String(investor.email || "").trim().toLowerCase() ===
          normalizedEmail && !investor.archived
    );

    if (!linkedInvestor) {
      return NextResponse.json(
        {
          error:
            "لا يوجد حساب مستثمر معتمد مرتبط بهذا البريد الإلكتروني.",
        },
        { status: 403 }
      );
    }

    const { error: updateError } =
      await getSupabaseAdmin().auth.admin.updateUserById(
        authUser.id,
        { password }
      );

    if (updateError) {
      console.error("[recovery-password:update]", updateError);

      return NextResponse.json(
        {
          error: "تعذر تحديث كلمة المرور. حاول مرة أخرى.",
        },
        { status: 502 }
      );
    }

    const now = new Date().toISOString();

    await mutateDb((fresh) => {
      const investor = (fresh.investors || []).find(
        (item: any) =>
          String(item.email || "").trim().toLowerCase() ===
          normalizedEmail
      );

      if (investor) {
        investor.supabaseUserId = authUser.id;
        investor.sessionRevokedAt = now;

        // إزالة أي كلمة مرور قديمة محفوظة داخل سجل المستثمر.
        delete investor.passwordHash;
      }

      fresh.auditLog = fresh.auditLog || [];

      fresh.auditLog.push({
        id: `AUD-${randomUUID()}`,
        timestamp: now,
        actor: authUser.email,
        actorRole: "investor",
        action: "إعادة تعيين كلمة المرور عبر رابط استعادة",
        entityId: investor?.id || authUser.id,
        entityName: investor?.name || authUser.email,
        details:
          "تم تغيير كلمة المرور عبر رابط استعادة. لم يتم تسجيل كلمة المرور في سجل التدقيق.",
      });
    });

    const response = NextResponse.json(
      { ok: true },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );

    clearSessionCookies(response);

    await supabase.auth
      .signOut({ scope: "local" })
      .catch(() => undefined);

    return response;
  } catch (error) {
    console.error("[recovery-password]", error);

    return NextResponse.json(
      {
        error:
          "تعذر إكمال عملية الاستعادة. حاول طلب رابط جديد.",
      },
      { status: 503 }
    );
  }
}