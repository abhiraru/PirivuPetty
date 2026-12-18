"use client";

import { useActionState } from "react";
import { Icon } from "@/components/ui/Icon";
import { formatINR } from "@/lib/money";
import { activateFestivalAction, createFestivalAction } from "@/modules/festivals/actions";
import { updateOpeningAction } from "@/modules/festivals/closeActions";

export function CreateFestivalForm({ suggested }: { suggested: { openingCash: number; openingBank: number; fromYear: number | null } }) {
  const [state, action, pending] = useActionState(createFestivalAction, {});
  const year = new Date().getFullYear();
  return (
    <form action={action} className="grid gap-3.5 sm:grid-cols-2">
      <label className="text-xs font-semibold text-muted">
        Festival name <span className="text-bad">*</span>
        <input name="name" defaultValue={`Festival ${year}`} required className="field mt-1" />
      </label>
      <label className="text-xs font-semibold text-muted">
        Year <span className="text-bad">*</span>
        <input name="year" type="number" defaultValue={year} required className="field mt-1 tabular-nums" />
      </label>
      <label className="text-xs font-semibold text-muted">
        Opening cash in hand (Rs)
        <input name="openingCash" type="number" step="0.01" min="0" inputMode="decimal" defaultValue={suggested.openingCash / 100} className="field mt-1 font-bold tabular-nums" />
      </label>
      <label className="text-xs font-semibold text-muted">
        Opening bank balance (Rs)
        <input name="openingBank" type="number" step="0.01" min="0" inputMode="decimal" defaultValue={suggested.openingBank / 100} className="field mt-1 font-bold tabular-nums" />
      </label>
      <p className="rounded-xl bg-subtle p-3 text-xs text-muted sm:col-span-2">
        {suggested.fromYear
          ? `Pre-filled from the closing balance of ${suggested.fromYear}.`
          : "No closed festival yet. Enter the balances you start with (0 if none)."}
      </p>
      <button disabled={pending} className="btn btn-primary btn-lg w-full sm:col-span-2">
        {pending ? <><span className="btn-spinner" />Creating...</> : <><Icon name="plus" />Create festival</>}
      </button>
      {state.error && <p role="alert" className="rounded-xl bg-bad-bg px-3 py-2 text-sm font-medium text-bad sm:col-span-2">{state.error}</p>}
    </form>
  );
}

export function ActivateButton({ id }: { id: string }) {
  const [state, action, pending] = useActionState(activateFestivalAction, {});
  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <button disabled={pending} className="btn btn-primary btn-sm">
        {pending ? <span className="btn-spinner" /> : <Icon name="check" />}Activate
      </button>
      {state.error && <span className="text-xs font-medium text-bad">{state.error}</span>}
      {state.message && <span className="text-xs font-medium text-good">{state.message}</span>}
    </form>
  );
}

/** Opening balances of a festival that has not started. Warns when they differ from the previous closing, and lets the admin fix them. */
export function OpeningForm({ id, cash, bank, previous }: { id: string; cash: number; bank: number; previous: { year: number; cash: number; bank: number } | null }) {
  const [state, action, pending] = useActionState(updateOpeningAction, {});
  const differs = previous !== null && (previous.cash !== cash || previous.bank !== bank);
  return (
    <form action={action} className="space-y-2.5 rounded-2xl bg-subtle p-3.5 text-sm">
      <input type="hidden" name="id" value={id} />
      {differs && previous && (
        <p className="rounded-xl bg-warn-bg px-3 py-2 text-xs font-medium text-warn">
          Differs from the {previous.year} closing (cash {formatINR(previous.cash)}, bank {formatINR(previous.bank)}).
        </p>
      )}
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-xs font-semibold text-muted">
          Opening cash (Rs)
          <input name="openingCash" type="number" step="0.01" min="0" inputMode="decimal" defaultValue={cash / 100} key={`c${cash}`} className="field mt-1 w-36 font-bold tabular-nums" />
        </label>
        <label className="text-xs font-semibold text-muted">
          Opening bank (Rs)
          <input name="openingBank" type="number" step="0.01" min="0" inputMode="decimal" defaultValue={bank / 100} key={`b${bank}`} className="field mt-1 w-36 font-bold tabular-nums" />
        </label>
        <button disabled={pending} className="btn btn-secondary btn-sm">Save opening</button>
        {state.ok && <span className="text-xs font-semibold text-good">Saved.</span>}
        {state.error && <span className="text-xs font-semibold text-bad">{state.error}</span>}
      </div>
    </form>
  );
}
