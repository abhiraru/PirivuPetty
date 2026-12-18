"use client";

import { useActionState, useEffect, useState } from "react";
import { formatINR } from "@/lib/money";
import { recordCollectionAction, savePledgeAction, voidCollectionAction } from "@/modules/collections/actions";
import { ConfirmVoid } from "./ui/ConfirmVoid";
import { Icon } from "./ui/Icon";
import { useSheetClose } from "./ui/Sheet";

/** Today in the browser's own timezone as YYYY-MM-DD, which is what a date input expects. */
const todayLocal = () => new Date().toLocaleDateString("en-CA");

export function PledgeForm({ householdId, current, note }: { householdId: string; current: number | null; note?: string | null }) {
  const [state, action, pending] = useActionState(savePledgeAction, {});
  return (
    <form action={action} className="grid gap-3 sm:grid-cols-[180px_1fr_auto] sm:items-end">
      <input type="hidden" name="householdId" value={householdId} />
      <label className="text-xs font-semibold text-muted">
        Promised amount (Rs)
        <input
          name="amount"
          type="number"
          step="0.01"
          min="0"
          inputMode="decimal"
          defaultValue={current === null ? "" : current / 100}
          placeholder="0"
          required
          className="field mt-1 font-bold tabular-nums"
        />
      </label>
      <label className="text-xs font-semibold text-muted">
        Note <span className="font-normal">(optional)</span>
        <input name="note" defaultValue={note ?? ""} placeholder="Promise note or installment plan" className="field mt-1" />
      </label>
      <button disabled={pending} className="btn btn-secondary w-full sm:w-auto">
        {pending ? <><span className="btn-spinner" />Saving...</> : <><Icon name="check" />{current === null ? "Save promise" : "Update promise"}</>}
      </button>
      {state.error && <p role="alert" className="rounded-xl bg-bad-bg px-3 py-2 text-sm font-medium text-bad sm:col-span-3">{state.error}</p>}
      {state.ok && <p className="rounded-xl bg-good-bg px-3 py-2 text-sm font-medium text-good sm:col-span-3">Promise saved.</p>}
    </form>
  );
}

const MODES = [
  { value: "CASH", label: "Cash" },
  { value: "CHEQUE", label: "Cheque" },
  { value: "ONLINE", label: "Online / UPI" },
] as const;

export function CollectionForm({
  householdId,
  balance = 0,
  collectors,
  defaultCollectorId,
}: {
  householdId: string;
  balance?: number;
  collectors?: { id: string; name: string }[];
  defaultCollectorId?: string;
}) {
  const [state, action, pending] = useActionState(recordCollectionAction, {});
  const closeSheet = useSheetClose();
  const [mode, setMode] = useState<(typeof MODES)[number]["value"]>("CASH");
  const [amount, setAmount] = useState(balance > 0 ? String(balance / 100) : "");
  // Pre-filled with today in the browser's timezone. Set after load so the server's clock never decides it.
  const [date, setDate] = useState("");
  const [today, setToday] = useState("");

  useEffect(() => {
    const t = todayLocal();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads the clock once on mount
    setToday(t);
    setDate(t);
  }, []);

  const quickAmounts = [
    ...(balance > 0 ? [{ label: `Full balance (${formatINR(balance)})`, value: balance / 100, highlight: true }] : []),
    { label: "₹500", value: 500, highlight: false },
    { label: "₹1,000", value: 1000, highlight: false },
    { label: "₹2,000", value: 2000, highlight: false },
  ];

  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="householdId" value={householdId} />
      <input type="hidden" name="mode" value={mode} />

      <div>
        <span className="mb-1.5 block text-xs font-semibold text-muted">Quick fill amount</span>
        <div className="flex flex-wrap gap-2">
          {quickAmounts.map((q) => (
            <button
              key={q.label}
              type="button"
              onClick={() => setAmount(String(q.value))}
              className={`rounded-xl px-3 py-2 text-xs font-bold transition ${
                q.highlight
                  ? "bg-warn-bg text-warn hover:opacity-90"
                  : "border bg-subtle text-fg hover:bg-subtle-2"
              }`}
            >
              {q.label}
            </button>
          ))}
        </div>
      </div>

      <label className="text-xs font-semibold text-muted">
        Amount received (Rs) <span className="text-bad">*</span>
        <input
          name="amount"
          type="number"
          step="0.01"
          min="0.01"
          inputMode="decimal"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="0.00"
          required
          className="field mt-1 text-base font-extrabold tabular-nums"
        />
      </label>

      <div>
        <span className="mb-1.5 block text-xs font-semibold text-muted">Payment method</span>
        <div className="grid grid-cols-3 gap-1 rounded-xl bg-subtle-2 p-1" role="radiogroup" aria-label="Payment method">
          {MODES.map((m) => {
            const on = mode === m.value;
            return (
              <button
                key={m.value}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setMode(m.value)}
                className={`min-h-[38px] rounded-lg px-2 py-1.5 text-xs font-bold transition ${
                  on ? "bg-card text-fg shadow-sm" : "text-muted hover:text-fg"
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </div>
      </div>

      {mode === "ONLINE" && (
        <label className="text-xs font-semibold text-muted">
          Payment / transaction ID <span className="text-bad">*</span>
          <input name="txnId" placeholder="e.g. UPI/635190823144" required className="field mt-1" />
        </label>
      )}

      {mode === "CHEQUE" && (
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="text-xs font-semibold text-muted">
            Cheque number <span className="text-bad">*</span>
            <input name="chequeNo" placeholder="449812" required className="field mt-1" />
          </label>
          <label className="text-xs font-semibold text-muted">
            Bank
            <input name="chequeBank" placeholder="SBI / Indian Bank" className="field mt-1" />
          </label>
          <label className="text-xs font-semibold text-muted">
            Cheque date
            <input name="chequeDate" type="date" className="field mt-1" />
          </label>
        </div>
      )}

      <div className={`grid gap-3 ${collectors ? "sm:grid-cols-2" : ""}`}>
        <label className="text-xs font-semibold text-muted">
          Date received <span className="text-bad">*</span>
          <input
            id="collectedOn"
            name="collectedOn"
            type="date"
            required
            value={date}
            max={today || undefined}
            onChange={(e) => setDate(e.target.value)}
            className="field mt-1"
          />
        </label>
        {collectors && (
          <label className="text-xs font-semibold text-muted">
            Taken by
            <select name="collectedBy" defaultValue={defaultCollectorId ?? ""} className="field mt-1">
              <option value="">Directly to treasurer</option>
              {collectors.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
        )}
      </div>

      <button disabled={pending} className="btn btn-primary btn-lg w-full">
        {pending ? <><span className="btn-spinner" />Recording...</> : <><Icon name="check" />Confirm payment</>}
      </button>

      {state.error && <p role="alert" className="rounded-xl bg-bad-bg px-3.5 py-2.5 text-sm font-medium text-bad">{state.error}</p>}
      {state.ok && (
        <div className="flex items-center justify-between gap-3 rounded-xl bg-good-bg px-3.5 py-2.5 text-sm font-medium text-good">
          <span>Payment recorded.</span>
          {closeSheet && (
            <button type="button" onClick={closeSheet} className="btn btn-secondary btn-sm">
              Done
            </button>
          )}
        </div>
      )}
    </form>
  );
}

export function VoidForm({ id }: { id: string }) {
  const [state, action, pending] = useActionState(voidCollectionAction, {});
  return (
    <form action={action}>
      <ConfirmVoid pending={pending} error={state.error}>
        <input type="hidden" name="id" value={id} />
      </ConfirmVoid>
    </form>
  );
}
