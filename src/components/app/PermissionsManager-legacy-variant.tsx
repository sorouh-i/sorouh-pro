"use client";
import {
  useEffect,
  useMemo,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import { Button } from "@/components/ui/button";

/* ─────────────────────────── Types ─────────────────────────── */
const modules = [
  ["dashboard", "لوحة التحكم"],
  ["investors", "المستثمرون"],
  ["profits", "الأرباح"],
  ["requests", "الطلبات"],
  ["transactions", "الحركات المالية"],
  ["bankAccounts", "الحسابات البنكية"],
  ["documents", "المستندات"],
  ["kyc", "التحقق من الهوية"],
  ["reports", "التقارير"],
  ["messages", "الرسائل"],
  ["notifications", "الإشعارات"],
  ["auditLog", "سجل التدقيق"],
  ["team", "إدارة الفريق"],
  ["settings", "الإعدادات"],
] as const;

const actions = [
  ["access", "دخول"],
  ["view", "مشاهدة"],
  ["create", "إضافة"],
  ["update", "تعديل"],
  ["delete", "حذف"],
  ["approve", "اعتماد"],
  ["reject", "رفض"],
  ["execute", "تنفيذ"],
  ["export", "تصدير"],
  ["settle", "تسوية"],
] as const;

type PermissionMap = Record<string, Record<string, boolean>>;

type Member = {
  email: string;
  name?: string;
  id?: string;
  permissions: PermissionMap;
  active?: boolean;
  customized?: boolean;
};

type InviteStatus = "pending" | "accepted" | "expired";

type InviteRecord = {
  id: string;
  name: string;
  email: string;
  accountType: "manager" | "investor";
  permissions?: PermissionMap;
  url: string;
  createdAt: number;
  expiresAt: number;
  status: InviteStatus;
};

const HISTORY_KEY = "demo_invite_history";
const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;

/* ─────────────────────────── Helpers ─────────────────────────── */
function loadHistory(): InviteRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((r: any) => ({
      ...r,
      status:
        r.status === "accepted"
          ? "accepted"
          : Date.now() > r.expiresAt
            ? "expired"
            : "pending",
    }));
  } catch {
    return [];
  }
}

function persistHistory(items: InviteRecord[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(items));
  } catch {}
}

function countPermissions(p?: PermissionMap): number {
  if (!p) return 0;
  return Object.values(p).reduce((sum, row) => {
    if (!row || typeof row !== "object") return sum;
    return sum + Object.values(row).filter(Boolean).length;
  }, 0);
}

function togglePermission(
  setter: Dispatch<SetStateAction<PermissionMap>>,
  module: string,
  action: string,
  value: boolean,
) {
  setter((prev) => ({
    ...prev,
    [module]: { ...(prev[module] || {}), [action]: value },
  }));
}

/* ─────────────────────────── Component ─────────────────────────── */
export function PermissionsManager() {
  const [members, setMembers] = useState<Member[]>([]);
  const [targetType, setTargetType] = useState<"manager" | "investor">("manager");
  const [selected, setSelected] = useState("");
  const [permissions, setPermissions] = useState<PermissionMap>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [inviteName, setInviteName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteType, setInviteType] = useState<"manager" | "investor">("manager");
  const [invitePermissions, setInvitePermissions] = useState<PermissionMap>({});
  const [inviting, setInviting] = useState(false);

  const [notice, setNotice] = useState("");
  const [history, setHistory] = useState<InviteRecord[]>([]);
  const [lastInviteUrl, setLastInviteUrl] = useState("");

  const currentMembers = useMemo(
    () => members.filter((m) => (targetType === "manager" ? !m.id : Boolean(m.id))),
    [members, targetType],
  );

  /* ── Load ── */
  async function load() {
    setLoading(true);
    try {
      const r = await fetch("/api/permissions", { cache: "no-store" });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "تعذر تحميل الصلاحيات");
      const list: Member[] = [
        ...(d.managers || []).map((x: any) => ({ ...x })),
        ...(d.investors || []).map((x: any) => ({ ...x })),
      ];
      setMembers(list);
      const active = list.find((m) => (targetType === "manager" ? !m.id : Boolean(m.id)));
      if (active) {
        setSelected(active.email);
        setPermissions(active.permissions || {});
      } else {
        setSelected("");
        setPermissions({});
      }
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "تعذر تحميل الصلاحيات");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setHistory(loadHistory());
  }, []);

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ── Sync selected member permissions ── */
  useEffect(() => {
    const m = currentMembers.find((x) => x.email === selected);
    setPermissions(m?.permissions || {});
  }, [selected, currentMembers]);

  /* ── Save existing account permissions ── */
  async function save() {
    setSaving(true);
    setNotice("");
    try {
      const r = await fetch("/api/permissions", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: selected, targetType, permissions }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "تعذر حفظ الصلاحيات");
      setNotice("تم حفظ الصلاحيات وتطبيقها على طلبات الخادم.");
      await load();
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "تعذر الحفظ");
    } finally {
      setSaving(false);
    }
  }

  /* ── Create invite ── */
  async function invite() {
    setNotice("");
    setInviting(true);
    try {
      const body: Record<string, unknown> = {
        name: inviteName.trim(),
        email: inviteEmail.trim().toLowerCase(),
        accountType: inviteType,
      };
      if (inviteType === "manager") body.permissions = invitePermissions;

      const r = await fetch("/api/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "تعذر إنشاء الدعوة");

      const url = `${window.location.origin}${d.inviteUrl}`;
      setLastInviteUrl(url);
      try {
        await navigator.clipboard.writeText(url);
      } catch {}

      const now = Date.now();
      const record: InviteRecord = {
        id:
          (d.id as string) ||
          `INV-${now}-${Math.random().toString(36).slice(2, 7)}`,
        name: inviteName.trim(),
        email: inviteEmail.trim().toLowerCase(),
        accountType: inviteType,
        permissions: inviteType === "manager" ? invitePermissions : undefined,
        url,
        createdAt: now,
        expiresAt: now + SEVEN_DAYS,
        status: "pending",
      };
      const next = [record, ...history].slice(0, 50);
      setHistory(next);
      persistHistory(next);

      setNotice(
        "تم إنشاء رابط الدعوة ونسخه إلى الحافظة. صالح لمدة 7 أيام ويُستخدم مرة واحدة.",
      );
      setInviteName("");
      setInviteEmail("");
      setInvitePermissions({});
      await load();
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "تعذر إنشاء الدعوة");
    } finally {
      setInviting(false);
    }
  }

  /* ── Copy / clear ── */
  async function copyUrl(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setNotice("تم نسخ رابط الدعوة.");
    } catch {
      setNotice("تعذر النسخ التلقائي — انسخ الرابط يدويًا.");
    }
  }

  function removeHistoryEntry(id: string) {
    const next = history.filter((r) => r.id !== id);
    setHistory(next);
    persistHistory(next);
  }

  function clearHistory() {
    if (
      typeof window !== "undefined" &&
      !confirm("حذف سجل الدعوات المحلي؟ لن يؤثر على الحسابات الفعلية.")
    )
      return;
    setHistory([]);
    persistHistory([]);
  }

  /* ── Derived ── */
  const inviteSelectedCount = countPermissions(invitePermissions);

  /* ── Render ── */
  return (
    <section className="space-y-5">
      {/* ═══════════ إنشاء دعوة ═══════════ */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <h3 className="font-bold">دعوة عضو جديد</h3>
            <p className="text-xs text-slate-500 mt-1">
              رابط صالح لمرة واحدة لمدة 7 أيام. الصلاحيات غير المحددة مرفوضة افتراضيًا.
            </p>
          </div>
          {inviteType === "manager" && (
            <div className="flex gap-2 text-xs">
              <button
                type="button"
                onClick={() => {
                  const next: PermissionMap = {};
                  for (const [m] of modules) {
                    next[m] = {};
                    for (const [a] of actions) next[m][a] = true;
                  }
                  setInvitePermissions(next);
                }}
                className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                تحديد الكل
              </button>
              <button
                type="button"
                onClick={() => setInvitePermissions({})}
                className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                إلغاء الكل
              </button>
            </div>
          )}
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          <input
            className="rounded-lg border bg-transparent px-3 py-2 text-sm"
            placeholder="اسم العضو"
            value={inviteName}
            onChange={(e) => setInviteName(e.target.value)}
          />
          <input
            className="rounded-lg border bg-transparent px-3 py-2 text-sm"
            placeholder="البريد الإلكتروني"
            type="email"
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
          />
          <select
            className="rounded-lg border bg-transparent px-3 py-2 text-sm"
            value={inviteType}
            onChange={(e) => setInviteType(e.target.value as "manager" | "investor")}
          >
            <option value="manager">مدير بصلاحيات مخصصة</option>
            <option value="investor">مستثمر</option>
          </select>
        </div>

        {inviteType === "manager" && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold">
                الصلاحيات التفصيلية للمدير الجديد
              </p>
              <span className="text-[11px] text-slate-500">
                {inviteSelectedCount} صلاحية محددة
              </span>
            </div>
            <div className="max-h-64 overflow-auto rounded-xl border border-slate-200 dark:border-slate-700 p-3 space-y-2">
              {modules.map(([module, title]) => {
                const selectedCount = Object.values(
                  invitePermissions[module] || {},
                ).filter(Boolean).length;
                return (
                  <div
                    key={module}
                    className="border-b border-slate-100 dark:border-slate-700 py-2 last:border-0"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <p className="text-xs font-semibold">{title}</p>
                      <span className="text-[10px] text-slate-400">
                        {selectedCount}/{actions.length}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-x-3 gap-y-1">
                      {actions.map(([action, label]) => (
                        <label
                          key={action}
                          className="flex items-center gap-1 text-[11px]"
                        >
                          <input
                            type="checkbox"
                            checked={invitePermissions[module]?.[action] === true}
                            onChange={(e) =>
                              togglePermission(
                                setInvitePermissions,
                                module,
                                action,
                                e.target.checked,
                              )
                            }
                          />
                          {label}
                        </label>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <Button
            onClick={invite}
            disabled={
              !inviteName.trim() ||
              !/^\S+@\S+\.\S+$/.test(inviteEmail) ||
              inviting
            }
          >
            {inviting ? "جارٍ إنشاء الدعوة..." : "إنشاء رابط الدعوة ونسخه"}
          </Button>
          {lastInviteUrl && (
            <button
              type="button"
              onClick={() => copyUrl(lastInviteUrl)}
              className="text-xs rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 px-3 py-2 hover:bg-emerald-100 dark:border-emerald-900/50 dark:bg-emerald-900/20 dark:text-emerald-200"
            >
              نسخ آخر رابط
            </button>
          )}
        </div>

        {lastInviteUrl && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 dark:border-emerald-900/50 dark:bg-emerald-900/20 p-3 space-y-1">
            <p className="text-xs font-semibold text-emerald-900 dark:text-emerald-100">
              آخر رابط دعوة أُنشئ
            </p>
            <div className="flex items-center gap-2">
              <input
                readOnly
                value={lastInviteUrl}
                className="flex-1 rounded-lg border border-emerald-200 bg-white/70 dark:bg-slate-900 px-2 py-1 text-[11px] font-mono"
              />
              <button
                type="button"
                onClick={() => copyUrl(lastInviteUrl)}
                className="rounded-lg bg-emerald-600 text-white px-2.5 py-1 text-xs hover:bg-emerald-700"
              >
                نسخ
              </button>
            </div>
            <p className="text-[11px] text-emerald-800 dark:text-emerald-200">
              صالح 7 أيام — لمرة واحدة. أرسله إلى بريد العضو.
            </p>
          </div>
        )}
      </div>

      {/* ═══════════ إدارة صلاحيات الحسابات ═══════════ */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-bold">إدارة صلاحيات الحسابات</h3>
          <select
            className="rounded-lg border bg-transparent px-3 py-2 text-sm"
            value={targetType}
            onChange={(e) => {
              setTargetType(e.target.value as "manager" | "investor");
              setSelected("");
            }}
          >
            <option value="manager">المديرون</option>
            <option value="investor">المستثمرون</option>
          </select>
        </div>

        {loading ? (
          <p className="text-sm text-slate-500">جارٍ تحميل الحسابات...</p>
        ) : (
          <>
            <select
              className="w-full rounded-lg border bg-transparent px-3 py-2 text-sm"
              value={selected}
              onChange={(e) => setSelected(e.target.value)}
            >
              <option value="">اختر الحساب</option>
              {currentMembers.map((m) => (
                <option key={m.email} value={m.email}>
                  {m.name || m.email} — {m.email}
                </option>
              ))}
            </select>

            {selected && (
              <div className="max-h-[520px] overflow-auto rounded-xl border border-slate-200 dark:border-slate-700">
                {modules.map(([module, title]) => {
                  const selectedCount = Object.values(
                    permissions[module] || {},
                  ).filter(Boolean).length;
                  return (
                    <div
                      key={module}
                      className="border-b border-slate-100 dark:border-slate-700 p-3 last:border-0"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="font-semibold text-sm">{title}</div>
                        <span className="text-[10px] text-slate-400">
                          {selectedCount}/{actions.length}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-x-4 gap-y-2">
                        {actions.map(([action, label]) => (
                          <label
                            key={action}
                            className="flex items-center gap-1.5 text-xs"
                          >
                            <input
                              type="checkbox"
                              checked={
                                permissions[module]?.[action] === true
                              }
                              onChange={(e) =>
                                togglePermission(
                                  setPermissions,
                                  module,
                                  action,
                                  e.target.checked,
                                )
                              }
                            />
                            {label}
                          </label>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-[11px] text-slate-500">
                {countPermissions(permissions)} صلاحية محددة للحساب
              </span>
              <Button onClick={save} disabled={!selected || saving}>
                {saving ? "جارٍ الحفظ..." : "حفظ الصلاحيات"}
              </Button>
            </div>
          </>
        )}

        {notice && (
          <p className="break-all rounded-lg bg-slate-100 dark:bg-slate-800 p-3 text-xs">
            {notice}
          </p>
        )}
      </div>

      {/* ═══════════ سجل الدعوات ═══════════ */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <h3 className="font-bold">سجل الدعوات</h3>
            <p className="text-xs text-slate-500 mt-1">
              سجل محلي للدعوات المُنشأة من هذا المتصفح.
            </p>
          </div>
          {history.length > 0 && (
            <button
              type="button"
              onClick={clearHistory}
              className="text-xs rounded-lg border border-red-200 text-red-700 px-2.5 py-1 hover:bg-red-50 dark:border-red-900/50 dark:text-red-300 dark:hover:bg-red-900/20"
            >
              مسح السجل
            </button>
          )}
        </div>

        {history.length === 0 ? (
          <p className="text-sm text-slate-500">لم تُنشئ أي دعوات بعد.</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
            <table className="min-w-full text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="px-3 py-2 text-right font-semibold">العضو</th>
                  <th className="px-3 py-2 text-right font-semibold">البريد</th>
                  <th className="px-3 py-2 text-right font-semibold">النوع</th>
                  <th className="px-3 py-2 text-right font-semibold">الصلاحيات</th>
                  <th className="px-3 py-2 text-right font-semibold">الحالة</th>
                  <th className="px-3 py-2 text-right font-semibold">ينتهي</th>
                  <th className="px-3 py-2 text-right font-semibold">الرابط</th>
                  <th className="px-3 py-2" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {history.map((r) => {
                  const expired = Date.now() > r.expiresAt;
                  const status: InviteStatus =
                    r.status === "accepted"
                      ? "accepted"
                      : expired
                        ? "expired"
                        : "pending";
                  const statusLabel =
                    status === "accepted"
                      ? "مقبولة"
                      : status === "expired"
                        ? "منتهية"
                        : "قيد الانتظار";
                  const statusClass =
                    status === "accepted"
                      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-300"
                      : status === "expired"
                        ? "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                        : "bg-amber-50 text-amber-700 dark:bg-amber-900/20 dark:text-amber-300";
                  return (
                    <tr key={r.id}>
                      <td className="px-3 py-2 font-medium">{r.name}</td>
                      <td
                        className="px-3 py-2 text-slate-500"
                        dir="ltr"
                      >
                        {r.email}
                      </td>
                      <td className="px-3 py-2">
                        {r.accountType === "manager" ? "مدير" : "مستثمر"}
                      </td>
                      <td className="px-3 py-2">
                        {r.accountType === "manager"
                          ? countPermissions(r.permissions)
                          : "—"}
                      </td>
                      <td className="px-3 py-2">
                        <span
                          className={`inline-block rounded-full px-2 py-0.5 ${statusClass}`}
                        >
                          {statusLabel}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-slate-500">
                        {new Date(r.expiresAt).toLocaleDateString("ar")}
                      </td>
                      <td className="px-3 py-2">
                        <button
                          type="button"
                          onClick={() => copyUrl(r.url)}
                          className="rounded border border-slate-200 dark:border-slate-700 px-2 py-0.5 hover:bg-slate-50 dark:hover:bg-slate-800"
                        >
                          نسخ
                        </button>
                      </td>
                      <td className="px-3 py-2 text-left">
                        <button
                          type="button"
                          onClick={() => removeHistoryEntry(r.id)}
                          className="text-red-600 hover:underline"
                        >
                          حذف
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}