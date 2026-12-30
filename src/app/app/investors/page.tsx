import { InvestorsClient } from "./InvestorsClient";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";

export default async function InvestorsPage() {
  const user = await getSessionUser();

  const canCreateInvestor = Boolean(
    user && user.role === "manager" && (await hasPermission(user, "investors", "create"))
  );
  const canDeleteInvestor = Boolean(
    user && user.role === "manager" && (await hasPermission(user, "investors", "delete"))
  );

  return (
    <InvestorsClient
      canCreateInvestor={canCreateInvestor}
      canDeleteInvestor={canDeleteInvestor}
    />
  );
}