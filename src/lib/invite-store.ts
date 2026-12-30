
export type InviteStatus = "active" | "revoked";
export type PermMap = Record<string, Record<string, boolean>>;

export type Invite = {
  token: string;
  name: string;
  email: string;
  accountType: "manager" | "investor";
  permissions: PermMap;
  status: InviteStatus;
  accountCreated: boolean;
  createdAt: number;
  createdBy?: string;
};

type KvClient = {
  get<T = unknown>(key: string): Promise<T | null | undefined>;
  set<T = unknown>(key: string, value: T): Promise<unknown>;
};

const KV_URL = process.env.KV_REST_API_URL;

const memory = ((globalThis as any).__inviteMem ??= new Map<string, Invite>()) as Map<string, Invite>;

async function kv(): Promise<KvClient | null> {
  if (!KV_URL) return null;

  try {
    const mod = await import("@vercel/kv");
    return mod.kv as unknown as KvClient;
  } catch {
    return null;
  }
}

function newToken(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);

  return Array.from(bytes, b =>
    b.toString(16).padStart(2, "0")
  ).join("");
}

export async function createInvite(
  input: Omit<Invite, "token" | "status" | "accountCreated" | "createdAt">
): Promise<Invite> {
  const rec: Invite = {
    ...input,
    token: newToken(),
    status: "active",
    accountCreated: false,
    createdAt: Date.now(),
  };

  const k = await kv();

  if (k) {
    await k.set(`invite:${rec.token}`, rec);

    const idxK = "invite:index";
    const list = (await k.get<Invite[]>(idxK)) ?? [];

    await k.set(idxK, [rec, ...list]);
  } else {
    memory.set(rec.token, rec);
  }

  return rec;
}

export async function getInvite(token: string): Promise<Invite | null> {
  const k = await kv();

  if (k) {
    return (await k.get<Invite>(`invite:${token}`)) ?? null;
  }

  return memory.get(token) ?? null;
}

export async function listInvites(): Promise<Invite[]> {
  const k = await kv();

  if (k) {
    return (await k.get<Invite[]>("invite:index")) ?? [];
  }

  return Array.from(memory.values()).sort(
    (a, b) => b.createdAt - a.createdAt
  );
}

export async function revokeInvite(token: string): Promise<boolean> {
  const inv = await getInvite(token);

  if (!inv) return false;

  inv.status = "revoked";

  const k = await kv();

  if (k) {
    await k.set(`invite:${token}`, inv);

    const list = (await k.get<Invite[]>("invite:index")) ?? [];

    await k.set(
      "invite:index",
      list.map(x => x.token === token ? inv : x)
    );
  } else {
    memory.set(token, inv);
  }

  return true;
}

export async function markAccountCreated(token: string): Promise<void> {
  const inv = await getInvite(token);

  if (!inv) return;

  inv.accountCreated = true;

  const k = await kv();

  if (k) {
    await k.set(`invite:${token}`, inv);

    const list = (await k.get<Invite[]>("invite:index")) ?? [];

    await k.set(
      "invite:index",
      list.map(x => x.token === token ? inv : x)
    );
  } else {
    memory.set(token, inv);
  }
}
