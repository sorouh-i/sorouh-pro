/** Pure invitation state transitions. Safe to re-run after a DB CAS conflict. */

export function isActiveInvite(item: any, now: number): boolean {
  if (item?.invited !== true || item.revokedAt || item.acceptedAt || Number(item.uses || 0) >= 1) return false;
  const expiresAt = Date.parse(String(item.expiresAt || ""));
  return Number.isFinite(expiresAt) && expiresAt > now;
}

export function assertCanCreateInvite(db: any, email: string, now: number): void {
  const normalizedEmail = email.trim().toLowerCase();
  const alreadyRegistered =
    (db.investors || []).some((i: any) => String(i.email || "").trim().toLowerCase() === normalizedEmail) ||
    Boolean(db.managerProfiles?.[normalizedEmail]) ||
    (db.pendingSignups || []).some((p: any) => {
      if (String(p.email || "").trim().toLowerCase() !== normalizedEmail) return false;
      if (p.acceptedAt || p.invited !== true) return true;
      return isActiveInvite(p, now);
    });
  if (alreadyRegistered) throw new Error("INVITE_EMAIL_EXISTS");
}

export function consumeInviteRecord(
  invite: any,
  input: { name: string; passwordHash: string; now?: string; authUserId?: string | null },
): "manager" | "investor" {
  if (!invite || invite.invited !== true) throw new Error("INVITE_INVALID");
  if (invite.revokedAt || invite.acceptedAt || Number(invite.uses || 0) >= 1 || Number(invite.maxUses || 1) !== 1) {
    throw new Error("INVITE_USED");
  }
  const expires = Date.parse(String(invite.expiresAt || ""));
  const nowMs = input.now ? Date.parse(input.now) : Date.now();
  if (!Number.isFinite(nowMs) || !Number.isFinite(expires) || expires <= nowMs) throw new Error("INVITE_EXPIRED");

  const acceptedAt = input.now || new Date().toISOString();
  invite.name = input.name;
  invite.uses = 1;
  invite.maxUses = 1;
  invite.passwordHash = input.passwordHash;
  invite.acceptedAt = acceptedAt;
  invite.invited = true;
  return invite.accountType === "manager" ? "manager" : "investor";
}

export function revokeInviteRecord(invite: any, actor: string, now = new Date().toISOString()): void {
  if (!invite) throw new Error("INVITE_NOT_FOUND");
  if (invite.acceptedAt || Number(invite.uses || 0) >= 1) throw new Error("INVITE_ALREADY_USED");
  if (invite.revokedAt) throw new Error("INVITE_ALREADY_REVOKED");
  invite.revokedAt = now;
  invite.revokedBy = actor;
}
