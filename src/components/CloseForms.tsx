"use client";

import { useActionState } from "react";
import { closeFestivalAction, reopenFestivalAction } from "@/modules/festivals/closeActions";
import { Icon } from "./ui/Icon";

export function CloseButton({ id, disabled }: { id: string; disabled: boolean }) {
  const [s, a, p] = useActionState(closeFestivalAction, {});
  return (
    <form
      action={a}
      className="space-y-2"
      onSubmit={(e) => {
        if (!confirm("Close this festival? It becomes read-only and the balances carry forward.")) e.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button disabled={disabled || p} className="btn btn-primary">
        {p ? <span className="btn-spinner" /> : <Icon name="shield" />}Close festival
      </button>
      {s.error && <p role="alert" className="rounded-xl bg-bad-bg px-3 py-2 text-sm font-medium text-bad">{s.error}</p>}
    </form>
  );
}

export function ReopenForm({ id }: { id: string }) {
  const [s, a, p] = useActionState(reopenFestivalAction, {});
  return (
    <form action={a} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <input name="reason" placeholder="Reason for reopening" required className="h-9 w-48 rounded-xl border bg-card px-3 text-xs" />
      <button disabled={p} className="btn btn-secondary btn-sm">Reopen</button>
      {s.error && <span className="text-xs font-medium text-bad">{s.error}</span>}
    </form>
  );
}
