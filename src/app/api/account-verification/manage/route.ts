export const dynamic = "force-dynamic";
export const revalidate = 0;

import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";
import { readDbStrict, mutateDb } from "@/lib/db";

async function managerAccess(action: "view" | "update") {
  const user = await getSessionUser();
  if (!user || user.role !== "manager") return { user: null, response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  if (!(await hasPermission(user, "investors", action))) return { user: null, response: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  return { user, response: null };
}

export async function GET() {
  const access = await managerAccess("view");
  if (access.response) return access.response;

  const db = await readDbStrict();
  const requests = (db.accountVerificationRequests || [])
    .map((r: any) => {
      const investor = db.investors.find((i: any) => i.id === r.investorId);
      return { ...r, investorName: investor?.name || r.investorName || "—", investorEmail: investor?.email || r.investorEmail || "—", verified: investor?.accountVerified === true };
    })
    .sort((a: any, b: any) => Date.parse(b.createdAt || "") - Date.parse(a.createdAt || ""));

  return NextResponse.json({ requests }, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(req: Request) {
  const access = await managerAccess("update");
  if (access.response) return access.response;
  const user = access.user!;

  let body: any;
  try { body = await req.json(); } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const requestId = String(body.requestId || "").trim();
  const action = String(body.action || "");
  const reason = String(body.reason || "").trim().slice(0, 1000);

  if (!requestId || !["approve", "reject", "revoke"].includes(action)) {
    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  }
  if ((action === "reject" || action === "revoke") && !reason) {
    return NextResponse.json({ error: "Reason required" }, { status: 400 });
  }

  try {
    const updated = await mutateDb((db) => {
      db.accountVerificationRequests ||= [];
      const request = db.accountVerificationRequests.find((r: any) => r.id === requestId);
      if (!request) throw new Error("REQUEST_NOT_FOUND");

      const investor = db.investors.find((i: any) => i.id === request.investorId);
      if (!investor) throw new Error("INVESTOR_NOT_FOUND");
      const now = new Date().toISOString();

      if (action === "approve") {
        if (request.status !== "pending") throw new Error("INVALID_STATE");
        request.status = "approved";
        request.reviewedAt = now;
        request.reviewedBy = user.email;
        request.updatedAt = now;
        investor.accountVerified = true;
        investor.accountVerifiedAt = now;
        investor.accountVerifiedBy = user.email;
        investor.accountVerificationRequestId = request.id;
        investor.accountVerificationRevokedAt = null;
        investor.accountVerificationRevokedBy = null;
        investor.accountVerificationRevocationReason = null;
      } else if (action === "reject") {
        if (request.status !== "pending") throw new Error("INVALID_STATE");
        request.status = "rejected";
        request.reviewedAt = now;
        request.reviewedBy = user.email;
        request.reviewReason = reason;
        request.updatedAt = now;
        investor.accountVerification = undefined;
      } else {
        if (investor.accountVerified !== true) throw new Error("NOT_VERIFIED");
        investor.accountVerified = false;
        investor.accountVerifiedAt = null;
        investor.accountVerifiedBy = null;
        investor.accountVerificationRevokedAt = now;
        investor.accountVerificationRevokedBy = user.email;
        investor.accountVerificationRevocationReason = reason;
        request.status = "revoked";
        request.revokedAt = now;
        request.revokedBy = user.email;
        request.revocationReason = reason;
        request.updatedAt = now;
      }

      db.auditLog ||= [];
      db.auditLog.push({
        id: crypto.randomUUID(),
        type: `account_verification_${action}`,
        action: `account_verification_${action}`,
        investorId: investor.id,
        requestId: request.id,
        actorEmail: user.email,
        createdAt: now,
        details: reason || "",
      });
      return { request: structuredClone(request), verified: investor.accountVerified === true };
    });

    return NextResponse.json(updated, { headers: { "Cache-Control": "no-store" } });
  } catch (error: any) {
    const code = error?.message;
    if (code === "REQUEST_NOT_FOUND" || code === "INVESTOR_NOT_FOUND") return NextResponse.json({ error: "Not found" }, { status: 404 });
    if (code === "INVALID_STATE") return NextResponse.json({ error: "Request already processed" }, { status: 409 });
    if (code === "NOT_VERIFIED") return NextResponse.json({ error: "Account is not verified" }, { status: 409 });
    console.error("[account-verification/manage] update failed", error);
    return NextResponse.json({ error: "Update failed" }, { status: 500 });
  }
}