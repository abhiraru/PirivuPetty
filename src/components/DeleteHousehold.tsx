"use client";

import { useActionState, useState } from "react";
import { deleteHouseholdAction } from "@/modules/households/actions";
import { Icon } from "./ui/Icon";

/** Danger section of the edit sheet. Two steps: press Delete, then confirm. The server checks again. */
export function DeleteHousehold({ id, name, promise }: { id: string; name: string; promise: string | null }) {
  const [state, action, pending] = useActionState(deleteHouseholdAction, {});
  const [sure, setSure] = useState(false);

  return (
    <section className="space-y-3 rounded-2xl border border-bad/30 bg-bad-bg p-4" aria-label="Delete household">
      <div>
        <h3 className="text-sm font-extrabold text-bad">Delete household</h3>
        <p className="text-xs text-muted">
          Only possible because {name} has no payments or receipts.{promise ? ` Their promise of ${promise} will be deleted too.` : ""} This cannot be undone.
        </p>
      </div>
      {!sure ? (
        <button type="button" onClick={() => setSure(true)} className="btn btn-secondary btn-sm text-bad">
          <Icon name="x" />Delete household
        </button>
      ) : (
        <form action={action} className="flex flex-wrap items-center gap-2">
          <input type="hidden" name="id" value={id} />
          <button disabled={pending} className="btn btn-sm bg-bad text-white">
            {pending ? <><span className="btn-spinner" />Deleting...</> : "Yes, delete"}
          </button>
          <button type="button" onClick={() => setSure(false)} className="btn btn-secondary btn-sm">Keep it</button>
        </form>
      )}
      {state.error && <p role="alert" className="text-sm font-medium text-bad">{state.error}</p>}
    </section>
  );
}
