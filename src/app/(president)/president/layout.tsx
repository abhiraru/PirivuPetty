import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { getCurrentUser } from "@/lib/auth";
import { PRESIDENT_GROUPS } from "@/lib/nav";
import { getActiveFestival } from "@/modules/festivals/queries";

export default async function PresidentLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "PRESIDENT") redirect("/");
  const festival = await getActiveFestival();
  return (
    <AppShell
      title="President"
      userName={user.name}
      groups={PRESIDENT_GROUPS}
      festival={festival ? { name: festival.name, status: festival.status } : null}
    >
      {children}
    </AppShell>
  );
}
