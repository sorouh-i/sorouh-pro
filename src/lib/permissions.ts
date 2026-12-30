import type { SessionUser } from "@/lib/session";
import { readDbStrict } from "@/lib/db";

export const PERMISSION_MODULES = [
  "dashboard", "investors", "profits", "requests", "transactions", "bankAccounts",
  "documents", "kyc", "reports", "messages", "notifications", "auditLog", "team", "settings", "accountRecovery",
] as const;
export type PermissionModule = typeof PERMISSION_MODULES[number];
export type PermissionAction = "access" | "view" | "create" | "update" | "delete" | "approve" | "reject" | "execute" | "export" | "settle";
export type PermissionSet = Record<PermissionModule, Partial<Record<PermissionAction, boolean>>>;

const PRIMARY_MANAGER_EMAILS = new Set(["manager@test.com", "admmn@gmail.com"]);
export function isPrimaryManagerEmail(email: string | null | undefined): boolean {
  const normalized = String(email || "").trim().toLowerCase();
  const configuredOwner = String(process.env.INVESTORDESK_OWNER_EMAIL || "").trim().toLowerCase();
  return PRIMARY_MANAGER_EMAILS.has(normalized) || Boolean(configuredOwner && normalized === configuredOwner);
}
function grantAccountRecoveryAdmin(permissions: PermissionSet): PermissionSet {
  permissions.accountRecovery = { access: true, view: true, create: true, update: true, delete: true, approve: true, reject: true, execute: true, export: true, settle: true };
  return permissions;
}

const MANAGER_ACTIONS: PermissionAction[] = ["access", "view", "create", "update", "delete", "approve", "reject", "execute", "export", "settle"];
const INVESTOR_MODULES: PermissionModule[] = ["dashboard", "profits", "requests", "transactions", "bankAccounts", "documents", "messages", "notifications", "reports", "settings"];

export function fullManagerPermissions(): PermissionSet {
  return Object.fromEntries(PERMISSION_MODULES.map((module) => [module, Object.fromEntries(MANAGER_ACTIONS.map((a) => [a, true]))])) as PermissionSet;
}
export function investorDefaultPermissions(): PermissionSet {
  const permissions = Object.fromEntries(PERMISSION_MODULES.map((module) => [module, {}])) as PermissionSet;
  for (const module of INVESTOR_MODULES) { permissions[module].access = true; permissions[module].view = true; }
  permissions.requests.create = true;
  permissions.requests.update = true;
  permissions.requests.delete = true;
  permissions.bankAccounts.create = true;
  permissions.bankAccounts.update = true;
  permissions.bankAccounts.delete = true;
  permissions.messages.create = true;
  permissions.messages.update = true;
  permissions.notifications.update = true;
  permissions.settings.update = true;
  permissions.kyc.access = true;
  permissions.kyc.view = true;
  permissions.kyc.create = true;
  return permissions;
}

export async function getUserPermissions(user: SessionUser): Promise<PermissionSet> {
  const db = await readDbStrict();
  if (user.role === "manager") {
    if (isPrimaryManagerEmail(user.email)) {
      // Primary owner always has full recovery/session-management privileges,
      // even if an old custom manager profile explicitly denied this module.
      if (user.email === "manager@test.com" || user.email === "admmn@gmail.com") return fullManagerPermissions();
      const profile = db.managerProfiles?.[user.email];
      return grantAccountRecoveryAdmin(profile?.permissions ? normalizePermissions(profile.permissions) : normalizePermissions({}));
    }
    const profile = Object.entries(db.managerProfiles || {}).find(([email]) => String(email).trim().toLowerCase() === user.email)?.[1];
    // Existing manager permission profiles predate the accountRecovery module.
    // Grant its basic actions only when the module is absent (not when explicitly restricted).
    if (!profile?.permissions) return fullManagerPermissions();
    const normalized = normalizePermissions(profile.permissions);
    const stored = profile.permissions as Record<string, unknown>;
    if (!Object.prototype.hasOwnProperty.call(stored, "accountRecovery")) {
      normalized.accountRecovery.access = true;
      normalized.accountRecovery.view = true;
      normalized.accountRecovery.create = true;
      normalized.accountRecovery.update = true;
    }
    return normalized;
  }
  const investor = (db.investors || []).find((item: any) => String(item.email || "").toLowerCase() === user.email);
  return investor?.permissions ? normalizePermissions(investor.permissions) : investorDefaultPermissions();
}

export function normalizeManagerPermissions(input: unknown): PermissionSet {
  const normalized = normalizePermissions(input);
  if (!input || typeof input !== "object" || !Object.prototype.hasOwnProperty.call(input, "accountRecovery")) {
    normalized.accountRecovery.access = true;
    normalized.accountRecovery.view = true;
    normalized.accountRecovery.create = true;
    normalized.accountRecovery.update = true;
  }
  return normalized;
}

export function normalizePermissions(input: unknown): PermissionSet {
  const output = Object.fromEntries(PERMISSION_MODULES.map((module) => [module, {}])) as PermissionSet;
  if (!input || typeof input !== "object") return output;
  for (const module of PERMISSION_MODULES) {
    const source = (input as any)[module];
    if (!source || typeof source !== "object") continue;
    for (const action of MANAGER_ACTIONS) if (typeof source[action] === "boolean") output[module][action] = source[action];
  }
  return output;
}

export async function hasPermission(user: SessionUser, module: PermissionModule, action: PermissionAction): Promise<boolean> {
  const permissions = await getUserPermissions(user);
  if (action !== "access" && permissions[module]?.access !== true) return false;
  return permissions[module]?.[action] === true;
}

export async function assertPermission(user: SessionUser, module: PermissionModule, action: PermissionAction): Promise<boolean> {
  return hasPermission(user, module, action);
}
