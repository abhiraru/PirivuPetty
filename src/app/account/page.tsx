import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { PageHeader } from "@/components/PageHeader";
import { Avatar } from "@/components/ui/Avatar";
import { Icon } from "@/components/ui/Icon";
import { StatusChip } from "@/components/ui/StatusChip";
import { getCurrentUser, signOut } from "@/lib/auth";
import { getRoleShellProps } from "@/lib/nav";
import { getActiveFestival } from "@/modules/festivals/queries";
import { PasswordForm } from "./PasswordForm";

export default async function AccountPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const festival = await getActiveFestival();
  const shell = await getRoleShellProps(user.role, festival?.id);

  return (
    <AppShell
      title={shell.title}
      userName={user.name}
      groups={shell.groups}
      bottomTabs={shell.bottomTabs}
      festival={festival ? { name: festival.name, status: festival.status } : null}
    >
      <div className="max-w-xl space-y-5">
        <PageHeader title="My account" subtitle="Profile details, password security, and session" />

        <section className="card flex flex-wrap items-center justify-between gap-4 p-5">
          <div className="flex min-w-0 items-center gap-4">
            <Avatar name={user.name} tone="accent" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="truncate text-base font-extrabold">{user.name}</p>
                <StatusChip status="Active" label={shell.title} toneOverride="info" />
              </div>
              <p className="text-xs text-muted">Signed in with committee credentials</p>
            </div>
          </div>

          <form
            action={async () => {
              "use server";
              await signOut({ redirectTo: "/login" });
            }}
          >
            <button className="btn btn-secondary btn-sm">
              <Icon name="out" />Sign out
            </button>
          </form>
        </section>

        <section className="card p-5">
          <h2 className="mb-1 text-base font-bold">Change password</h2>
          <p className="mb-4 text-xs text-muted">Use at least 8 characters. Keep your credentials private.</p>
          <PasswordForm />
        </section>
      </div>
    </AppShell>
  );
}
