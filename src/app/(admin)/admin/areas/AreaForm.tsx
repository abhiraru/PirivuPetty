"use client";

import { useActionState } from "react";
import { Icon } from "@/components/ui/Icon";
import { createAreaAction } from "@/modules/areas/actions";

export function AreaForm() {
  const [state, action, pending] = useActionState(createAreaAction, {});
  return (
    <form action={action} className="grid gap-3.5">
      <label className="text-xs font-semibold text-muted">
        Area name <span className="text-bad">*</span>
        <input name="name" placeholder="e.g. Temple North" required className="field mt-1" />
      </label>
      <label className="text-xs font-semibold text-muted">
        Description <span className="font-normal">(optional)</span>
        <input name="description" placeholder="Streets or landmarks covered" className="field mt-1" />
      </label>
      <button disabled={pending} className="btn btn-primary btn-lg w-full">
        {pending ? <><span className="btn-spinner" />Adding...</> : <><Icon name="plus" />Add area</>}
      </button>
      {state.error && <p role="alert" className="rounded-xl bg-bad-bg px-3 py-2 text-sm font-medium text-bad">{state.error}</p>}
    </form>
  );
}
