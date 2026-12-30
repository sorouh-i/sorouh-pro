export const dynamic = "force-dynamic";
export const revalidate = 0;

import { NextResponse } from "next/server";
import { readDb } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "manager" || !(await hasPermission(user, "kyc", "view"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const db = await readDb();  // ✨ await ضروري
  const investors = db.investors || [];

  const kycDocs = (db.kycDocuments || [])
    .map((k: any) => {
      const inv = investors.find((i: any) => i.id === k.investorId);
      return {
        ...k,
        investorName: inv?.name || "—",
        investorEmail: inv?.email || "—",
      };
    })
    .sort((a: any, b: any) => (a.uploadedAt < b.uploadedAt ? 1 : -1));

  return NextResponse.json(
    { kycDocuments: kycDocs },
    { headers: { "Cache-Control": "no-store" } }
  );
}