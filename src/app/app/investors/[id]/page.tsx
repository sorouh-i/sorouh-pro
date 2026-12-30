// app/app/investors/[id]/page.tsx
import { InvestorDetail } from "./InvestorDetail";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getSessionUser();
  const canIssueAccessLink = Boolean(
    user && user.role === "manager" && (await hasPermission(user, "investors", "create"))
  );

  return <InvestorDetail id={id} canIssueAccessLink={canIssueAccessLink} />;
}