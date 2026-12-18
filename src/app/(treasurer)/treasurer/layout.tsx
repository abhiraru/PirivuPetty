import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { getCurrentUser } from "@/lib/auth";
import { getTreasurerGroups } from "@/lib/nav";
import { getActiveFestival } from "@/modules/festivals/queries";

export default async function TreasurerLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "TREASURER") redirect("/");
  const festival = await getActiveFestival();
  const groups = await getTreasurerGroups(festival?.id);

  return (
    <AppShell
      title="Treasurer"
      userName={user.name}
      groups={groups}
      festival={festival ? { name: festival.name, status: festival.status } : null}
    >
      {children}
    </AppShell>
  );
}
