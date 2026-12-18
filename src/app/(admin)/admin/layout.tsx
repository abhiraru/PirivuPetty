import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { getCurrentUser } from "@/lib/auth";
import { ADMIN_GROUPS } from "@/lib/nav";
import { getActiveFestival } from "@/modules/festivals/queries";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "ADMIN") redirect("/");
  const festival = await getActiveFestival();
  return (
    <AppShell
      title="Admin"
      userName={user.name}
      groups={ADMIN_GROUPS}
      festival={festival ? { name: festival.name, status: festival.status } : null}
    >
      {children}
    </AppShell>
  );
}
