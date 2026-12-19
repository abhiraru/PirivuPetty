"use client";

import { useActionState } from "react";
import { Icon } from "@/components/ui/Icon";
import { createUserAction, resetPasswordAction } from "@/modules/users/actions";

export function CreateUserForm() {
  const [state, action, pending] = useActionState(createUserAction, {});
  return (
    <form action={action} className="grid gap-3.5 sm:grid-cols-2">
      <label className="text-xs font-semibold text-muted">
        Full name <span className="text-bad">*</span>
        <input name="name" placeholder="e.g. Ravi Kumar" required className="field mt-1" />
      </label>
      <label className="text-xs font-semibold text-muted">
        Username <span className="text-bad">*</span>
        <input name="username" placeholder="e.g. ravi.collector" required className="field mt-1" />
      </label>
      <label className="text-xs font-semibold text-muted">
        Phone <span className="font-normal">(optional)</span>
        <input name="phone" type="tel" inputMode="tel" placeholder="10-digit mobile" className="field mt-1" />
      </label>
      <label className="text-xs font-semibold text-muted">
        Role <span className="text-bad">*</span>
        <select name="role" className="field mt-1">
          <option value="COLLECTOR">Collector</option>
          <option value="TREASURER">Treasurer</option>
          <option value="PRESIDENT">President (read-only oversight)</option>
        </select>
      </label>
      <label className="text-xs font-semibold text-muted sm:col-span-2">
        Initial password <span className="text-bad">*</span>
        <input name="password" type="password" placeholder="At least 8 characters" required className="field mt-1" />
      </label>
      <button disabled={pending} className="btn btn-primary btn-lg w-full sm:col-span-2">
        {pending ? <><span className="btn-spinner" />Creating...</> : <><Icon name="plus" />Create user</>}
      </button>
      {state.error && <p role="alert" className="rounded-xl bg-bad-bg px-3 py-2 text-sm font-medium text-bad sm:col-span-2">{state.error}</p>}
      {state.ok && <p className="rounded-xl bg-good-bg px-3 py-2 text-sm font-medium text-good sm:col-span-2">User created.</p>}
    </form>
  );
}

export function ResetPasswordForm({ id }: { id: string }) {
  const [state, action, pending] = useActionState(resetPasswordAction, {});
  return (
    <form action={action} className="flex flex-wrap items-center gap-1.5">
      <input type="hidden" name="id" value={id} />
      <input name="password" type="password" placeholder="New password" aria-label="New password" className="h-9 w-36 rounded-xl border bg-card px-3 text-xs" />
      <button disabled={pending} className="btn btn-secondary btn-sm">Reset</button>
      {state.error && <span className="text-xs font-medium text-bad">{state.error}</span>}
      {state.ok && <span className="text-xs font-medium text-good">Done</span>}
    </form>
  );
}
