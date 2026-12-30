export const dynamic = "force-dynamic";
export const revalidate = 0;

import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { mutateDb, readDbStrict } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";

const BANK_ACCOUNT_CURRENCIES = new Set(["SAR", "AED", "KWD", "QAR", "BHD", "OMR", "USD"]);
const noStore = { "Cache-Control": "no-store, no-cache, max-age=0", Pragma: "no-cache" };
const fail = (message: string, status = 400) => NextResponse.json({ error: message }, { status, headers: noStore });
const clean = (value: unknown, max = 120) => typeof value === "string" ? value.trim().slice(0, max) : "";
function logo(value: unknown): string | null {
  const input = clean(value, 1000);
  if (!input) return "";
  try { const parsed = new URL(input); return parsed.protocol === "https:" ? input : null; } catch { return null; }
}

export async function GET() {
  const user = await getSessionUser();
  if (!user) return fail("Unauthorized", 401);
  const manager = user.role === "manager";
  if (manager && !(await hasPermission(user, "bankAccounts", "view"))) return fail("Forbidden", 403);
  try {
    const db = await readDbStrict();
    return NextResponse.json({
      countries: (db.bankDirectoryCountries || []).filter((item: any) => manager || item.isActive !== false),
      banks: (db.bankDirectory || []).filter((item: any) => manager || item.isActive !== false).map((bank: any) => ({
        ...bank,
        supportedCurrencies: (bank.supportedCurrencies || []).filter((code: string) =>
          (db.supportedCurrencies || []).some((currency: any) => currency.code === code && currency.isActive !== false)),
      })),
      currencies: (db.supportedCurrencies || []).filter((item: any) => manager || item.isActive !== false),
    }, { headers: noStore });
  } catch { return fail("تعذر تحميل دليل البنوك", 503); }
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return fail("Unauthorized", 401);
  if (user.role !== "manager") return fail("Forbidden", 403);
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) return fail("بيانات غير صالحة");
  const kind = clean(body.kind, 20);
  const id = clean(body.id, 100);
  const code = clean(body.code, 2).toUpperCase();
  let exists = false;
  try {
    const snapshot = await readDbStrict();
    exists = kind === "bank" ? snapshot.bankDirectory.some((item: any) => item.id === id) : kind === "country" ? snapshot.bankDirectoryCountries.some((item: any) => item.code === code) : false;
  } catch { return fail("تعذر قراءة دليل البنوك", 503); }
  if (!(await hasPermission(user, "bankAccounts", exists ? "update" : "create"))) return fail("لا تملك صلاحية إضافة أو تعديل دليل البنوك", 403);
  const now = new Date().toISOString();
  try {
    const result = await mutateDb((db) => {
      if (kind === "bank") {
        const countryCode = clean(body.countryCode, 2).toUpperCase();
        const name = clean(body.name, 120);
        const nameEn = clean(body.nameEn, 120);
        const submittedLogo = body.logoUrl === undefined ? undefined : logo(body.logoUrl);
        const supportedCurrencies: string[] = Array.isArray(body.supportedCurrencies)
          ? [...new Set<string>(body.supportedCurrencies.map((code: unknown) => clean(code, 12).toUpperCase()).filter((code: string) => Boolean(code)))]
          : [];
        if (!name || !/^[A-Z]{2}$/.test(countryCode) || !db.bankDirectoryCountries.some((country: any) => country.code === countryCode)) throw new Error("اسم البنك والدولة مطلوبان ويجب أن تكون الدولة موجودة");
        if (submittedLogo === null) throw new Error("رابط الشعار يجب أن يكون HTTPS صالحاً");
        if (!supportedCurrencies.length || supportedCurrencies.some((code: string) => !BANK_ACCOUNT_CURRENCIES.has(code) || !db.supportedCurrencies.some((currency: any) => currency.code === code))) throw new Error("اختر عملة واحدة على الأقل من العملات المعرفة في النظام");
        const index = db.bankDirectory.findIndex((bank: any) => bank.id === id);
        const duplicate = db.bankDirectory.some((bank: any, i: number) => i !== index && bank.countryCode === countryCode && bank.name.toLowerCase() === name.toLowerCase());
        if (duplicate) throw new Error("هذا البنك مسجل مسبقاً في الدولة المحددة");
        const old = index >= 0 ? db.bankDirectory[index] : {};
        const logoUrl = submittedLogo === undefined ? String(old.logoUrl || "") : submittedLogo;
        const logoChanged = submittedLogo !== undefined && index >= 0 && String(old.logoUrl || "") !== logoUrl;
        const item = { ...old, id: index >= 0 ? old.id : `BANK-${randomUUID()}`, countryCode, name, nameEn, logoUrl, ...(submittedLogo !== undefined && (index < 0 || logoChanged) ? { logoSourceUrl: "", logoSourceKind: "manager", logoVerified: false, logoManaged: true } : {}), supportedCurrencies, isActive: body.isActive === undefined ? old.isActive !== false : body.isActive === true, updatedAt: now, ...(index < 0 ? { createdAt: now } : {}) };
        if (index >= 0) db.bankDirectory[index] = item; else db.bankDirectory.push(item);
        return item;
      }
      if (kind === "country") {
        const code = clean(body.code, 2).toUpperCase();
        const name = clean(body.name, 100);
        const nameEn = clean(body.nameEn, 100);
        const flag = clean(body.flag, 8);
        const currency = clean(body.currency, 12).toUpperCase();
        if (!/^[A-Z]{2}$/.test(code) || !name || !nameEn || !BANK_ACCOUNT_CURRENCIES.has(currency) || !db.supportedCurrencies.some((item: any) => item.code === currency)) throw new Error("بيانات الدولة أو العملة المحلية غير صالحة");
        const index = db.bankDirectoryCountries.findIndex((item: any) => item.code === code);
        const old = index >= 0 ? db.bankDirectoryCountries[index] : {};
        const item = { ...old, code, name, nameEn, flag, currency, isActive: body.isActive === undefined ? old.isActive !== false : body.isActive === true, updatedAt: now };
        if (index >= 0) db.bankDirectoryCountries[index] = item; else db.bankDirectoryCountries.push(item);
        return item;
      }
      throw new Error("نوع البيانات غير معروف");
    });
    return NextResponse.json({ ok: true, item: result }, { headers: noStore });
  } catch (error) { return fail(error instanceof Error ? error.message : "تعذر حفظ البيانات"); }
}

export async function PATCH(req: Request) {
  const user = await getSessionUser();
  if (!user) return fail("Unauthorized", 401);
  if (user.role !== "manager" || !(await hasPermission(user, "bankAccounts", "update"))) return fail("Forbidden", 403);
  const body = await req.json().catch(() => null);
  if (!body || !["bank", "country"].includes(body?.kind) || typeof body.isActive !== "boolean") return fail("بيانات الحالة غير صالحة");
  try {
    await mutateDb((db) => {
      const list = body.kind === "bank" ? db.bankDirectory : db.bankDirectoryCountries;
      const item = list.find((entry: any) => body.kind === "bank" ? entry.id === body.id : entry.code === body.code);
      if (!item) throw new Error("العنصر غير موجود");
      item.isActive = body.isActive;
      item.updatedAt = new Date().toISOString();
    });
    return NextResponse.json({ ok: true }, { headers: noStore });
  } catch (error) { return fail(error instanceof Error ? error.message : "تعذر تحديث الحالة", 404); }
}
