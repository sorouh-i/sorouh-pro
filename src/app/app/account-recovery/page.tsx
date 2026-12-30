import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/session";
import { hasPermission, isPrimaryManagerEmail } from "@/lib/permissions";
import AccountRecoveryClient from "./AccountRecoveryClient";

export default async function AccountRecoveryPage() {
  const user = await getSessionUser();
  if (!user || user.role !== "manager" || (!isPrimaryManagerEmail(user.email) && (!(await hasPermission(user, "accountRecovery", "access")) || !(await hasPermission(user, "accountRecovery", "view"))))) {
    redirect("/app/dashboard");
  }
  return <AccountRecoveryClient />;
}
