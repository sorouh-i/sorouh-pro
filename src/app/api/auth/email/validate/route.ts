import { resolve4, resolve6, resolveMx } from "node:dns/promises";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

function isMissingDnsRecord(error: unknown): boolean {
  const code = (error as { code?: string } | null)?.code;
  return code === "ENOTFOUND" || code === "ENODATA";
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!/^[^\s@]+@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+$/.test(email)) {
    return NextResponse.json({ ok: false, error: "البريد الإلكتروني غير صحيح. أدخل عنوانًا صالحًا." }, { status: 400 });
  }

  const domain = email.slice(email.lastIndexOf("@") + 1);
  try {
    let hasMailRoute = false;
    try {
      const mxRecords = await resolveMx(domain);
      hasMailRoute = mxRecords.length > 0;
    } catch (error) {
      if (!isMissingDnsRecord(error)) throw error;
    }

    // RFC-compatible fallback: some valid mail domains use implicit MX (A/AAAA).
    if (!hasMailRoute) {
      const [ipv4, ipv6] = await Promise.allSettled([resolve4(domain), resolve6(domain)]);
      hasMailRoute = (ipv4.status === "fulfilled" && ipv4.value.length > 0) ||
        (ipv6.status === "fulfilled" && ipv6.value.length > 0);
      const failures = [ipv4, ipv6].filter((result) => result.status === "rejected");
      const unexpectedFailure = failures.find((result) =>
        result.status === "rejected" && !isMissingDnsRecord(result.reason)
      );
      if (!hasMailRoute && unexpectedFailure?.status === "rejected") {
        throw unexpectedFailure.reason;
      }
    }

    if (!hasMailRoute) {
      return NextResponse.json({ ok: false, error: "البريد الإلكتروني غير صحيح أو أن نطاقه لا يستقبل البريد." }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[auth/email/validate] Domain DNS lookup failed:", error);
    return NextResponse.json({ ok: false, error: "تعذر التحقق من نطاق البريد مؤقتًا. حاول مرة أخرى." }, { status: 503 });
  }
}
