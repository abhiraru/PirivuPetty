"use client";

import { useActionState } from "react";
import { saveClosingCheckAction } from "@/modules/festivals/closeActions";
import { Icon } from "./ui/Icon";

/** The treasurer types what was really counted and what the bank statement says. The app compares it with its own figures. */
export function ClosingCheckForm({ initial }: { initial: { cash: number | null; bank: number | null; note: string | null } }) {
  const [s, a, p] = useActionState(saveClosingCheckAction, {});
  return (
    <form action={a} className="grid gap-3.5 sm:grid-cols-2">
      <label className="text-xs font-semibold text-muted">
        Cash counted in hand (Rs) <span className="text-bad">*</span>
        <input
          name="countedCash"
          type="number"
          step="0.01"
          min="0"
          inputMode="decimal"
          required
          defaultValue={initial.cash === null ? "" : initial.cash / 100}
          className="field mt-1 font-bold tabular-nums"
        />
      </label>
      <label className="text-xs font-semibold text-muted">
        Bank statement balance (Rs) <span className="text-bad">*</span>
        <input
          name="countedBank"
          type="number"
          step="0.01"
          min="0"
          inputMode="decimal"
          required
          defaultValue={initial.bank === null ? "" : initial.bank / 100}
          className="field mt-1 font-bold tabular-nums"
        />
      </label>
      <label className="text-xs font-semibold text-muted sm:col-span-2">
        Note <span className="font-normal">(required if the numbers differ from the app)</span>
        <input
          name="note"
          defaultValue={initial.note ?? ""}
          placeholder="e.g. Bank charges of Rs 118 not yet recorded"
          className="field mt-1"
        />
      </label>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <button disabled={p} className="btn btn-primary w-full sm:w-auto">
          {p ? <span className="btn-spinner" /> : <Icon name="check" />}Save closing check
        </button>
        {s.error && <p role="alert" className="rounded-xl bg-bad-bg px-3 py-2 text-sm font-medium text-bad">{s.error}</p>}
        {s.ok && <p className="rounded-xl bg-good-bg px-3 py-2 text-sm font-medium text-good">Closing check saved.</p>}
      </div>
    </form>
  );
}
