"use client";

import { useActionState } from "react";
import { Icon } from "@/components/ui/Icon";
import { changePasswordAction } from "@/modules/users/actions";

export function PasswordForm() {
  const [s, a, p] = useActionState(changePasswordAction, {});
  return (
    <form action={a} className="flex max-w-sm flex-col gap-3.5">
      <label className="text-xs font-semibold text-muted">
        Current password
        <input name="current" type="password" placeholder="Enter current password" autoComplete="current-password" required className="field mt-1" />
      </label>
      <label className="text-xs font-semibold text-muted">
        New password <span className="font-normal">(8+ characters)</span>
        <input name="next" type="password" placeholder="Enter new password" autoComplete="new-password" required className="field mt-1" />
      </label>
      <label className="text-xs font-semibold text-muted">
        Confirm new password
        <input name="confirm" type="password" placeholder="Repeat new password" autoComplete="new-password" required className="field mt-1" />
      </label>
      <button disabled={p} className="btn btn-primary mt-1 w-full sm:w-fit">
        {p ? <><span className="btn-spinner" />Updating...</> : <><Icon name="shield" />Change password</>}
      </button>
      {s.error && <p role="alert" className="rounded-xl bg-bad-bg px-3 py-2 text-sm font-medium text-bad">{s.error}</p>}
      {s.ok && <p className="rounded-xl bg-good-bg px-3 py-2 text-sm font-medium text-good">Password changed.</p>}
    </form>
  );
}
