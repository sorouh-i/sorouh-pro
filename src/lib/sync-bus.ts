"use client";

let installed = false;

function broadcast(payload: Record<string, any>) {
  try {
    window.dispatchEvent(new CustomEvent("sorouh-sync", { detail: payload }));
  } catch {}
  try {
    if (typeof BroadcastChannel !== "undefined") {
      const ch = new BroadcastChannel("sorouh-sync");
      ch.postMessage(payload);
      ch.close();
    }
  } catch {}
}

export function notifySync(payload: Record<string, any> = {}) {
  if (typeof window === "undefined") return;
  broadcast({ ts: Date.now(), ...payload });
}

export function subscribeSync(handler: (detail: any) => void): () => void {
  if (typeof window === "undefined") return () => {};
  const wHandler = (e: Event) => handler((e as CustomEvent).detail);
  window.addEventListener("sorouh-sync", wHandler);

  let ch: BroadcastChannel | null = null;
  if (typeof BroadcastChannel !== "undefined") {
    try {
      ch = new BroadcastChannel("sorouh-sync");
      ch.onmessage = (e) => handler(e.data);
    } catch {}
  }

  return () => {
    window.removeEventListener("sorouh-sync", wHandler);
    ch?.close();
  };
}

export function installSyncInterceptor() {
  if (installed || typeof window === "undefined") return;
  installed = true;
  const origFetch = window.fetch.bind(window);
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const res = await origFetch(input as any, init);
    const method = (init?.method || "GET").toUpperCase();
    if (["POST", "PATCH", "PUT", "DELETE"].includes(method) && res.ok) {
      try {
        const url =
          typeof input === "string"
            ? input
            : input instanceof URL
              ? input.toString()
              : (input as Request).url;
        if (url && !url.includes("/api/auth/")) {
          notifySync({ url, method });
        }
      } catch {}
    }
    return res;
  };
}

if (typeof window !== "undefined") {
  installSyncInterceptor();
}