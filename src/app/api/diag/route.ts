export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export async function GET() {
  const url =
    (process.env.NEXT_PUBLIC_SUPABASE_URL || "") +
    "/rest/v1/app_state?id=eq.main&select=id";
  const key = process.env.SUPABASE_SECRET_KEY || "";

  const results: Record<string, unknown> = {
    node: process.version,
    timestamp: new Date().toISOString(),
  };

  const t0 = Date.now();
  try {
    const r = await fetch(url, {
      headers: { apikey: key, Authorization: "Bearer " + key },
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    const text = await r.text();
    results.rawFetch = { durationMs: Date.now() - t0, status: r.status, bodyPrefix: text.slice(0, 80) };
  } catch (e: any) {
    results.rawFetch = { durationMs: Date.now() - t0, error: e?.message, cause: e?.cause?.code };
  }

  const t1 = Date.now();
  try {
    const { data, error } = await getSupabaseAdmin()
      .from("app_state").select("id, updated_at").eq("id", "main").maybeSingle();
    results.supabaseSdk = { durationMs: Date.now() - t1, data, error };
  } catch (e: any) {
    results.supabaseSdk = { durationMs: Date.now() - t1, error: e?.message, cause: e?.cause?.code };
  }

  const t2 = Date.now();
  try {
    const { data, error } = await getSupabaseAdmin()
      .from("app_state").select("data, updated_at").eq("id", "main").maybeSingle();
    const dataSize = data?.data ? JSON.stringify(data.data).length : 0;
    results.fullDataRead = { durationMs: Date.now() - t2, dataSizeBytes: dataSize, error: error ? error.message : null };
  } catch (e: any) {
    results.fullDataRead = { durationMs: Date.now() - t2, error: e?.message };
  }
  // (د) per-section sizes (helps identify which array is bloating app_state)
  try {
    const { data: full } = await getSupabaseAdmin()
      .from("app_state").select("data").eq("id", "main").maybeSingle();
    if (full?.data && typeof full.data === "object") {
      const sizes: Record<string, number> = {};
      for (const [k, v] of Object.entries(full.data as Record<string, unknown>)) {
        try {
          sizes[k] = JSON.stringify(v).length;
        } catch {
          sizes[k] = -1;
        }
      }
      results.sectionSizes = Object.fromEntries(
        Object.entries(sizes).sort((a, b) => b[1] - a[1])
      );
    }
  } catch (e: any) {
    results.sectionSizes = { error: e?.message };
  }
  
  // (هـ) analyze investors + messages structure
  try {
    const { data: full } = await getSupabaseAdmin()
      .from("app_state").select("data").eq("id", "main").maybeSingle();
    const d = full?.data as any;
    if (d) {
      const invs: any[] = Array.isArray(d.investors) ? d.investors : [];
      const msgs: any[] = Array.isArray(d.messages) ? d.messages : [];
      const invKeys: Record<string, number> = {};
      for (const inv of invs.slice(0, 5)) {
        if (inv && typeof inv === "object") {
          for (const k of Object.keys(inv)) {
            try { invKeys[k] = (invKeys[k] || 0) + JSON.stringify(inv[k]).length; }
            catch { invKeys[k] = (invKeys[k] || 0) + 1; }
          }
        }
      }
      const largestInvField = Object.entries(invKeys).sort((a,b) => b[1]-a[1]).slice(0, 5);
      const msgKeys: Record<string, number> = {};
      for (const m of msgs.slice(0, 5)) {
        if (m && typeof m === "object") {
          for (const k of Object.keys(m)) {
            try { msgKeys[k] = (msgKeys[k] || 0) + JSON.stringify(m[k]).length; }
            catch { msgKeys[k] = (msgKeys[k] || 0) + 1; }
          }
        }
      }
      const largestMsgField = Object.entries(msgKeys).sort((a,b) => b[1]-a[1]).slice(0, 5);
      results.deepAnalysis = {
        investorsCount: invs.length,
        messagesCount: msgs.length,
        avgInvestorBytes: invs.length ? Math.round(JSON.stringify(invs).length / invs.length) : 0,
        avgMessageBytes: msgs.length ? Math.round(JSON.stringify(msgs).length / msgs.length) : 0,
        largestInvestorFields: largestInvField,
        largestMessageFields: largestMsgField,
        sampleInvestorKeys: invs[0] ? Object.keys(invs[0]) : [],
        sampleMessageKeys: msgs[0] ? Object.keys(msgs[0]) : [],
      };
    }
  } catch (e: any) {
    results.deepAnalysis = { error: e?.message };
  }

  return NextResponse.json(results, { headers: { "Cache-Control": "no-store, max-age=0" } });
}
