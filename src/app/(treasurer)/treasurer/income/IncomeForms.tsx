"use client";

import { useActionState, useEffect, useState } from "react";
import { ConfirmVoid } from "@/components/ui/ConfirmVoid";
import { Icon } from "@/components/ui/Icon";
import { Segmented } from "@/components/ui/Segmented";
import { addIncomeAction, voidIncomeAction } from "@/modules/income/actions";
import { SOURCES, SOURCE_LABEL } from "@/modules/income/schema";

const todayLocal = () => new Date().toLocaleDateString("en-CA");

export function IncomeForm() {
  const [s, action, pending] = useActionState(addIncomeAction, {});
  const [date, setDate] = useState("");
  const [today, setToday] = useState("");
  useEffect(() => {
    const t = todayLocal();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads the clock once on mount
    setToday(t);
    setDate(t);
  }, []);
  return (
    <form action={action} className="grid gap-3.5 sm:grid-cols-2">
      <label className="text-xs font-semibold text-muted">
        Source <span className="text-bad">*</span>
        <select name="source" defaultValue="BANK_INTEREST" className="field mt-1">
          {SOURCES.map((k) => <option key={k} value={k}>{SOURCE_LABEL[k]}</option>)}
        </select>
      </label>
      <label className="text-xs font-semibold text-muted">
        Amount (Rs) <span className="text-bad">*</span>
        <input name="amount" type="number" step="0.01" min="0.01" inputMode="decimal" placeholder="0.00" required className="field mt-1 font-bold tabular-nums" />
      </label>
      <div className="text-xs font-semibold text-muted">
        Received in
        <div className="mt-1">
          <Segmented name="receivedIn" label="Received in" value="BANK" options={[{ value: "BANK", label: "Bank" }, { value: "CASH", label: "Cash in hand" }]} />
        </div>
      </div>
      <label className="text-xs font-semibold text-muted">
        Date received <span className="text-bad">*</span>
        <input id="receivedOn" name="receivedOn" type="date" required value={date} max={today || undefined} onChange={(e) => setDate(e.target.value)} className="field mt-1" />
      </label>
      <label className="text-xs font-semibold text-muted sm:col-span-2">
        Note <span className="font-normal">(optional)</span>
        <input name="description" placeholder="e.g. Savings account interest, quarter to September" className="field mt-1" />
      </label>
      <label className="text-xs font-semibold text-muted sm:col-span-2">
        Reference <span className="font-normal">(optional)</span>
        <input name="reference" placeholder="Bank entry, sponsor receipt number..." className="field mt-1" />
      </label>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <button disabled={pending} className="btn btn-primary btn-lg w-full">
          {pending ? <><span className="btn-spinner" />Adding...</> : <><Icon name="plus" />Add income</>}
        </button>
        {s.error && <p role="alert" className="w-full rounded-xl bg-bad-bg px-3 py-2 text-sm font-medium text-bad">{s.error}</p>}
        {s.ok && <p className="w-full rounded-xl bg-good-bg px-3 py-2 text-sm font-medium text-good">Income added.</p>}
      </div>
    </form>
  );
}

export function VoidIncomeForm({ id }: { id: string }) {
  const [s, a, p] = useActionState(voidIncomeAction, {});
  return (
    <form action={a}>
      <ConfirmVoid pending={p} error={s.error}>
        <input type="hidden" name="id" value={id} />
      </ConfirmVoid>
    </form>
  );
}
