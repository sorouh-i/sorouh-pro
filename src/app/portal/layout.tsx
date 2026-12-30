import { getSessionUser } from "@/lib/session";
import { redirect } from "next/navigation";
import { PortalShell } from "@/components/portal/PortalShell";

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role !== "investor") redirect("/app/dashboard");

  return <PortalShell user={user}>{children}</PortalShell>;
}