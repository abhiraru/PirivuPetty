import { PageHeader } from "@/components/PageHeader";
import { Avatar } from "@/components/ui/Avatar";
import { Sheet } from "@/components/ui/Sheet";
import { StatusChip } from "@/components/ui/StatusChip";
import { toggleUserAction } from "@/modules/users/actions";
import { listUsers } from "@/modules/users/queries";
import { CreateUserForm, ResetPasswordForm } from "./UserForms";

export default async function UsersPage() {
  const users = await listUsers();
  return (
    <div className="space-y-5">
      <PageHeader title="Users" subtitle="Manage collector, treasurer, and administrator accounts.">
        <Sheet
          triggerLabel="Create user"
          triggerIcon="plus"
          mode="drawer"
          title="Create user"
          subtitle="Issue an account for a collector or treasurer"
        >
          <CreateUserForm />
        </Sheet>
      </PageHeader>

      <section className="card overflow-hidden">
        <div className="border-b px-5 py-3.5">
          <h2 className="text-sm font-extrabold">All accounts ({users.length})</h2>
        </div>
        <ul className="divide-y">
          {users.map((u) => {
            const roleLabel = u.role.charAt(0) + u.role.slice(1).toLowerCase();
            return (
              <li key={u.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar name={u.name} tone={u.role === "ADMIN" ? "accent" : "subtle"} />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-bold">{u.name}</p>
                      <span className="rounded-full bg-subtle-2 px-2.5 py-0.5 text-[11px] font-bold text-muted">{roleLabel}</span>
                      <StatusChip status={u.isActive ? "Active" : "Disabled"} />
                    </div>
                    <p className="text-xs text-muted">
                      @{u.username}
                      {u.phone ? ` · ${u.phone}` : ""}
                    </p>
                  </div>
                </div>
                {u.role !== "ADMIN" && (
                  <div className="flex flex-wrap items-center gap-2.5">
                    <ResetPasswordForm id={u.id} />
                    <form action={toggleUserAction}>
                      <input type="hidden" name="id" value={u.id} />
                      <input type="hidden" name="active" value={String(!u.isActive)} />
                      <button className="btn btn-secondary btn-sm">{u.isActive ? "Disable" : "Enable"}</button>
                    </form>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
