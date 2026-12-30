"use client";

import { subscribeSync } from "@/lib/sync-bus";
import { createContext, useContext, useEffect, useCallback, useRef, useState, type ReactNode } from "react";
import { createLiveDataCacheKey, createUserScopedStorageKey, normalizeSessionScope } from "@/lib/session-scope";

type Subscriber = {
  setData: (d: unknown) => void;
  setLoading: (l: boolean) => void;
  setLastSync: (d: Date | null) => void;
  setError: (message: string | null) => void;
  intervalMs: number;
};

type Shared = {
  url: string;
  data: unknown;
  loading: boolean;
  lastSync: Date | null;
  error: string | null;
  subs: Set<Subscriber>;
  timer: ReturnType<typeof setInterval> | null;
  inflight: Promise<void> | null;
  lastFetchAt: number;
};

const registry = new Map<string, Shared>();
const SHARED_CACHE_MS = 1000;

const LiveDataSessionContext = createContext("anonymous");
const AUTH_SESSION_CHANGE_KEY = "sorouh:auth-session-change";

export function notifyAuthSessionChanged() {
  try {
    localStorage.setItem(AUTH_SESSION_CHANGE_KEY, `${Date.now()}:${Math.random()}`);
  } catch {}
}

export function LiveDataSessionProvider({
  scope,
  children,
}: { scope: string; children: ReactNode }) {
  const normalizedScope = normalizeSessionScope(scope);
  useEffect(() => {
    const onSessionChange = (event: StorageEvent) => {
      if (event.key === AUTH_SESSION_CHANGE_KEY && event.newValue) {
        // Cookies are shared by tabs in one browser profile. Reload every
        // stale tab so its server-rendered identity and all API requests agree.
        window.location.reload();
      }
    };
    window.addEventListener("storage", onSessionChange);
    return () => window.removeEventListener("storage", onSessionChange);
  }, []);
  return (
    <LiveDataSessionContext.Provider value={normalizedScope}>
      {children}
    </LiveDataSessionContext.Provider>
  );
}

export function useLiveDataSessionScope() {
  return useContext(LiveDataSessionContext);
}

export function userScopedStorageKey(key: string, scope: string) {
  return createUserScopedStorageKey(key, scope);
}

// ? ��� �����: �� ������ 401�
let authFailed = false;
// ??????????? Global Interval Multiplier ???????????
let globalMultiplier = 1;

export function setGlobalIntervalMultiplier(m: number) {
  const next = Math.max(0.1, Math.min(100, m));
  if (next === globalMultiplier) return;
  globalMultiplier = next;
  // ��� ����� �� �������� ������ ������� ������
  registry.forEach((s) => restartTimer(s));
}

export function getGlobalIntervalMultiplier(): number {
  return globalMultiplier;
}

function ensureShared(cacheKey: string, url: string): Shared {
  let s = registry.get(cacheKey);
  if (!s) {
    s = {
      url,
      data: null,
      loading: true,
      lastSync: null,
      error: null,
      subs: new Set(),
      timer: null,
      inflight: null,
      lastFetchAt: 0,
    };
    registry.set(cacheKey, s);
  }
  return s;
}

function broadcast(s: Shared) {
  s.subs.forEach((sub) => {
    sub.setData(s.data);
    sub.setLoading(s.loading);
    sub.setLastSync(s.lastSync);
    sub.setError(s.error);
  });
}

/**
 * ? ��� ������ 401: ���� �� �������ʡ ���� ����� ����� ������ ������.
 */
function killAllAndRedirect() {
  if (authFailed) return;
  authFailed = true;

  registry.forEach((s) => {
    if (s.timer) {
      clearInterval(s.timer);
      s.timer = null;
    }
    s.subs.clear();
  });
  registry.clear();

  if (typeof window !== "undefined") {
    const path = window.location.pathname;
    if (!path.includes("/login") && !path.includes("/signup")) {
      window.location.href = "/login";
    }
  }
}

async function fetchShared(url: string, s: Shared, force = false) {
  if (authFailed) return;

  if (!force && typeof document !== "undefined" && document.visibilityState === "hidden") {
    return;
  }
  if (s.inflight) return s.inflight;

  const p = (async () => {
    try {
      const res = await fetch(url, { cache: "no-store" });

      // ? ���� ������ ? ���� �� ���
      if (res.status === 401) {
        killAllAndRedirect();
        return;
      }

      if (!res.ok) {
        const body = await res.json().catch(() => null);
        s.error = typeof body?.error === "string"
          ? body.error
          : `���� ����� �������� (HTTP ${res.status})`;
        return;
      }

      const text = await res.text();
      if (!text) {
        s.error = "������� ������ �����";
        return;
      }
      const json = JSON.parse(text);
      s.data = json;
      s.error = null;
      s.lastSync = new Date();
      s.lastFetchAt = Date.now();
    } catch (error) {
      // Preserve last good data, but surface the failure to pages that need it.
      s.error = error instanceof Error ? error.message : "���� ������� �������";
    } finally {
      s.loading = false;
      s.inflight = null;
      broadcast(s);
    }
  })();

  s.inflight = p;
  return p;
}

function effectiveInterval(s: Shared): number {
  let min = Infinity;
  s.subs.forEach((sub) => {
    if (sub.intervalMs < min) min = sub.intervalMs;
  });
  const base = min === Infinity ? 15000 : min;
  return Math.round(base * globalMultiplier);
}

function restartTimer(s: Shared) {
  if (authFailed) return;
  if (s.timer) {
    clearInterval(s.timer);
    s.timer = null;
  }
  if (s.subs.size === 0) return;
  const ms = effectiveInterval(s);
  s.timer = setInterval(() => fetchShared(s.url, s), ms);
}

let visibilityBound = false;
function bindVisibility() {
  if (visibilityBound || typeof document === "undefined") return;
  visibilityBound = true;
  document.addEventListener("visibilitychange", () => {
    if (authFailed) return;
    if (document.visibilityState === "visible") {
      registry.forEach((s) => {
        if (s.subs.size > 0) fetchShared(s.url, s);
      });
    }
  });
}

/**
 * ? ���� ���� �������� logout �� �� ���� ������ �� polling �����.
 * �������� �� �� ����� ������.
 */
export function stopAllLiveData() {
  authFailed = true;
  registry.forEach((s) => {
    if (s.timer) clearInterval(s.timer);
    s.timer = null;
    s.subs.clear();
  });
  registry.clear();
}

/** Start a clean client cache after a successful, new authentication. */
export function resetLiveDataSession() {
  registry.forEach((s) => {
    if (s.timer) clearInterval(s.timer);
    s.timer = null;
    s.subs.clear();
  });
  registry.clear();
  authFailed = false;
}

export function useLiveData<T>(url: string, intervalMs = 15000) {
  const sessionScope = useContext(LiveDataSessionContext);
  const cacheKey = createLiveDataCacheKey(sessionScope, url);
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastSync, setLastSync] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);
  const mountedRef = useRef(true);

  const reload = useCallback(async () => {
    const s = registry.get(cacheKey);
    if (s) {
      s.lastFetchAt = 0;
      await fetchShared(url, s, true);
    }
  }, [cacheKey, url]);

  // === Auto-reload on global sync events ===
  const __srReloadRef = useRef(reload);
  __srReloadRef.current = reload;
  useEffect(() => {
    return subscribeSync(() => {
      try {
        if (__srReloadRef.current) __srReloadRef.current();
      } catch {}
    });
  }, []);

useEffect(() => {
    if (authFailed) {
      // �� ���� ����� ��� 401
      setLoading(false);
      return;
    }

    bindVisibility();
    mountedRef.current = true;
    setData(null);
    setLoading(true);
    setLastSync(null);
    setError(null);
    const s = ensureShared(cacheKey, url);

    const sub: Subscriber = {
      setData: (d) => mountedRef.current && setData(d as T),
      setLoading: (l) => mountedRef.current && setLoading(l),
      setLastSync: (d) => mountedRef.current && setLastSync(d),
      setError: (message) => mountedRef.current && setError(message),
      intervalMs,
    };
    s.subs.add(sub);

    if (s.data !== null) {
      setData(s.data as T);
      setLoading(s.loading);
      setLastSync(s.lastSync);
      setError(s.error);
    }

    if (Date.now() - s.lastFetchAt > SHARED_CACHE_MS) {
      fetchShared(url, s);
    }

    restartTimer(s);

    return () => {
      mountedRef.current = false;
      s.subs.delete(sub);
      restartTimer(s);
    };
  }, [cacheKey, url, intervalMs]);

  return { data, loading, lastSync, error, reload };
}