import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { getCurrentUser } from "@/lib/auth";
import { COLLECTOR_GROUPS, COLLECTOR_TABS } from "@/lib/nav";
import { getActiveFestival } from "@/modules/festivals/queries";

export default async function CollectorLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "COLLECTOR") redirect("/");
  const festival = await getActiveFestival();
  return (
    <AppShell
      title="Collector"
      userName={user.name}
      groups={COLLECTOR_GROUPS}
      festival={festival ? { name: festival.name, status: festival.status } : null}
      bottomTabs={COLLECTOR_TABS}
    >
      {children}
    </AppShell>
  );
}
