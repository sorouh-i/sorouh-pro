import { getSessionUser } from "@/lib/session";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app/AppShell";
import { getUserPermissions } from "@/lib/permissions";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const authenticatedUser = user as NonNullable<typeof user>;
  if (authenticatedUser.role !== "manager") redirect("/portal/dashboard");

  const permissions = await getUserPermissions(authenticatedUser);
  return <AppShell user={authenticatedUser} permissions={permissions}>{children}</AppShell>;
}