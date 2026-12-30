export const dynamic = "force-dynamic";
export const revalidate = 0;

import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";
import { readDbStrict, mutateDb } from "@/lib/db";

export async function GET() {
  const user = await getSessionUser();
  if (!user || user.role !== "investor") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!(await hasPermission(user, "dashboard", "view"))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const db = await readDbStrict();
  const investor = db.investors.find(
    (i: any) => String(i.email || "").toLowerCase() === String(user.email || "").toLowerCase()
  );
  if (!investor) return NextResponse.json({ error: "Investor not found" }, { status: 404 });

  const requests = (db.accountVerificationRequests || [])
    .filter((r: any) => r.investorId === investor.id)
    .sort((a: any, b: any) => Date.parse(b.createdAt || "") - Date.parse(a.createdAt || ""));

  return NextResponse.json({
    verified: investor.accountVerified === true,
    verifiedAt: investor.accountVerifiedAt || null,
    latestRequest: requests[0] || null,
    requests,
  }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user || user.role !== "investor") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!(await hasPermission(user, "dashboard", "view"))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: any = {};
  try { body = await req.json(); } catch {}
  const reason = String(body.reason || "").trim().slice(0, 1000);

  try {
    const result = await mutateDb((db) => {
      const investor = db.investors.find(
        (i: any) => String(i.email || "").toLowerCase() === String(user.email || "").toLowerCase()
      );
      if (!investor) throw new Error("INVESTOR_NOT_FOUND");
      if (investor.accountVerified === true) throw new Error("ALREADY_VERIFIED");

      db.accountVerificationRequests ||= [];
      const pending = db.accountVerificationRequests.find(
        (r: any) => r.investorId === investor.id && r.status === "pending"
      );
      if (pending) return { request: pending, alreadyPending: true };

      const now = new Date().toISOString();
      const request = {
        id: crypto.randomUUID(),
        investorId: investor.id,
        investorName: investor.name || "",
        investorEmail: investor.email || user.email,
        reason,
        status: "pending",
        createdAt: now,
        updatedAt: now,
      };
      db.accountVerificationRequests.push(request);
      db.auditLog ||= [];
      db.auditLog.push({
        id: crypto.randomUUID(),
        type: "account_verification_requested",
        action: "account_verification_requested",
        investorId: investor.id,
        requestId: request.id,
        actorEmail: user.email,
        createdAt: now,
        details: reason,
      });
      return { request, alreadyPending: false };
    });

    return NextResponse.json(result, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error: any) {
    if (error?.message === "INVESTOR_NOT_FOUND") return NextResponse.json({ error: "Not found" }, { status: 404 });
    if (error?.message === "ALREADY_VERIFIED") return NextResponse.json({ error: "Already verified" }, { status: 409 });
    console.error("[account-verification] request failed", error);
    return NextResponse.json({ error: "Request failed" }, { status: 500 });
  }
}