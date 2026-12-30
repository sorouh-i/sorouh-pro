export const dynamic = "force-dynamic";
export const revalidate = 0;

import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { mutateDb, readDbStrict } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";

const SUPPORTED_CURRENCY_CODES = new Set(["SAR", "AED", "KWD", "QAR", "BHD", "OMR", "USD", "USDT", "BTC", "ETH", "BNB"]);
const SUPPORTED_NETWORKS = new Set(["TRC20", "ERC20", "BEP20", "Polygon", "Bitcoin", "Solana"]);
const noStore = { "Cache-Control": "no-store, no-cache, max-age=0", Pragma: "no-cache" };
const fail = (message: string, status = 400) => NextResponse.json({ error: message }, { status, headers: noStore });
const validLogo = (value: unknown) => {
  if (value === undefined || value === "") return "";
  if (typeof value !== "string" || value.length > 1000) return null;
  try { const url = new URL(value); return url.protocol === "https:" ? value : null; } catch { return null; }
};

export async function GET() {
  const user = await getSessionUser();
  if (!user) return fail("Unauthorized", 401);
  const db = await readDbStrict();
  const manager = user.role === "manager";
  if (manager && !(await hasPermission(user, "bankAccounts", "view"))) return fail("Forbidden", 403);
  const activeCodes = new Set((db.supportedCurrencies || []).filter((item: any) => item.isActive !== false).map((item: any) => String(item.code).toUpperCase()));
  const methods = (db.companyPaymentMethods || []).filter((item: any) => (manager || (item.isActive !== false && (item.depositEnabled || item.withdrawEnabled))) && (manager || activeCodes.has(String(item.currency || "").toUpperCase())));
  const platforms = (db.companyPaymentPlatforms || []).filter((item: any) => manager || item.isActive !== false);
  const currencies = (db.supportedCurrencies || []).filter((item: any) => manager || item.isActive !== false);
  return NextResponse.json({ methods, platforms, currencies }, { headers: noStore });
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return fail("Unauthorized", 401);
  if (user.role !== "manager") return fail("Forbidden", 403);
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) return fail("بيانات غير صالحة");
  const kind = String(body.kind || "");
  const id = typeof body.id === "string" && body.id.trim() ? body.id.trim() : "";
  let exists = false;
  try {
    const snapshot = await readDbStrict();
    if (kind === "method") exists = (snapshot.companyPaymentMethods || []).some((item: any) => item.id === id);
    else if (kind === "platform") exists = (snapshot.companyPaymentPlatforms || []).some((item: any) => item.id === id || item.name.toLowerCase() === String(body.name || "").trim().toLowerCase());
    else if (kind === "currency") exists = (snapshot.supportedCurrencies || []).some((item: any) => item.code === String(body.code || "").trim().toUpperCase());
  } catch { return fail("تعذر قراءة كتالوج وسائل الدفع", 503); }
  const requiredPermission = exists ? "update" : "create";
  if (!(await hasPermission(user, "bankAccounts", requiredPermission))) return fail("لا تملك صلاحية إضافة أو تعديل هذا العنصر", 403);
  const now = new Date().toISOString();
  const itemId = id || `PAY-${randomUUID()}`;
  const logoUrl = validLogo(body.logoUrl);
  if (logoUrl === null) return fail("رابط الشعار يجب أن يكون HTTPS صالحاً وبحد أقصى 1000 حرف");

  try {
    const result = await mutateDb((db) => {
      if (kind === "method") {
        const name = String(body.name || "").trim().slice(0, 80);
        const currency = String(body.currency || "").trim().toUpperCase();
        const network = String(body.network || "").trim().slice(0, 40);
        const depositAddress = String(body.depositAddress || "").trim().slice(0, 220);
        const min = Number(body.min), max = Number(body.max), decimals = Number(body.decimals), usdRate = Number(body.usdRate);
        if (!name || !/^[A-Z0-9]{2,12}$/.test(currency) || (body.depositEnabled !== false && !depositAddress) || !db.supportedCurrencies.some((entry: any) => entry.code === currency && entry.isActive !== false) || !SUPPORTED_NETWORKS.has(network) || !Number.isFinite(min) || min <= 0 || !Number.isFinite(max) || max < min || !Number.isInteger(decimals) || decimals < 0 || decimals > 12 || !Number.isFinite(usdRate) || usdRate <= 0) throw new Error("تحقق من اسم الأصل والعملة والشبكة والحدود وسعر التحويل");
        const index = db.companyPaymentMethods.findIndex((item: any) => item.id === itemId);
        const old = index >= 0 ? db.companyPaymentMethods[index] : {};
        const item = { ...old, id: itemId, name, currency, network, depositAddress, min, max, decimals, usdRate, eta: String(body.eta || "مراجعة يدوية").trim().slice(0, 60), logoUrl, isActive: body.isActive === undefined ? old.isActive !== false : body.isActive !== false, depositEnabled: body.depositEnabled !== false, withdrawEnabled: body.withdrawEnabled !== false, updatedAt: now, ...(index < 0 ? { createdAt: now } : {}) };
        if (index >= 0) db.companyPaymentMethods[index] = item; else db.companyPaymentMethods.push(item);
        return item;
      }
      if (kind === "platform") {
        const name = String(body.name || "").trim().slice(0, 80);
        if (!name) throw new Error("اسم المنصة مطلوب");
        const index = db.companyPaymentPlatforms.findIndex((item: any) => item.id === id || item.name.toLowerCase() === name.toLowerCase());
        const old = index >= 0 ? db.companyPaymentPlatforms[index] : {};
        const item = { ...old, id: index >= 0 ? old.id : itemId, name, logoUrl, isActive: body.isActive === undefined ? old.isActive !== false : body.isActive !== false, updatedAt: now };
        if (index >= 0) db.companyPaymentPlatforms[index] = item; else db.companyPaymentPlatforms.push(item);
        return item;
      }
      if (kind === "currency") {
        const code = String(body.code || "").trim().toUpperCase();
        const name = String(body.name || "").trim().slice(0, 80);
        const symbol = String(body.symbol || code).trim().slice(0, 12);
        const decimals = Number(body.decimals);
        if (!SUPPORTED_CURRENCY_CODES.has(code) || !name || !Number.isInteger(decimals) || decimals < 0 || decimals > 12) throw new Error("بيانات العملة غير صالحة");
        const index = db.supportedCurrencies.findIndex((item: any) => item.code === code);
        const old = index >= 0 ? db.supportedCurrencies[index] : {};
        const item = { ...old, code, name, symbol, decimals, logoUrl, isActive: body.isActive === undefined ? old.isActive !== false : body.isActive !== false, updatedAt: now };
        if (index >= 0) db.supportedCurrencies[index] = item; else db.supportedCurrencies.push(item);
        return item;
      }
      throw new Error("نوع عنصر الكتالوج غير معروف");
    });
    return NextResponse.json({ ok: true, item: result }, { headers: noStore });
  } catch (error) {
    return fail(error instanceof Error ? error.message : "تعذر حفظ العنصر", 400);
  }
}

export async function PATCH(req: Request) {
  const user = await getSessionUser();
  if (!user) return fail("Unauthorized", 401);
  if (user.role !== "manager" || !(await hasPermission(user, "bankAccounts", "update"))) return fail("Forbidden", 403);
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return fail("بيانات التعديل غير صالحة");
  const { kind, id, code, isActive } = body;
  if (!['method', 'platform', 'currency'].includes(kind) || typeof isActive !== "boolean") return fail("بيانات الحالة غير صالحة");
  try {
    await mutateDb((db) => {
      const list = kind === 'method' ? db.companyPaymentMethods : kind === 'platform' ? db.companyPaymentPlatforms : db.supportedCurrencies;
      const item = list.find((entry: any) => kind === 'currency' ? entry.code === code : entry.id === id);
      if (!item) throw new Error("العنصر غير موجود");
      item.isActive = isActive;
      item.updatedAt = new Date().toISOString();
    });
    return NextResponse.json({ ok: true }, { headers: noStore });
  } catch (error) { return fail(error instanceof Error ? error.message : "تعذر تحديث الحالة", 404); }
}
