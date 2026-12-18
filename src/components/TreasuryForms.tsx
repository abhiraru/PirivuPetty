"use client";

import { useActionState, useRef, useState } from "react";
import { validateBill } from "@/lib/bills";
import {
  addExpenseAction,
  bankMoveAction,
  createCategoryAction,
  moveChequeAction,
  recordHandoverReceivedAction,
  requestHandoverAction,
  resolveHandoverAction,
  voidExpenseAction,
} from "@/modules/treasury/actions";
import type { FormState } from "@/modules/users/actions";
import { compressImage } from "./compressImage";
import { ConfirmVoid } from "./ui/ConfirmVoid";
import { Icon } from "./ui/Icon";

function Msg({ s, done }: { s: FormState; done: string }) {
  return (
    <>
      {s.error && <p role="alert" className="w-full rounded-xl bg-bad-bg px-3.5 py-2.5 text-sm font-medium text-bad">{s.error}</p>}
      {s.ok && <p className="w-full rounded-xl bg-good-bg px-3.5 py-2.5 text-sm font-medium text-good">{done}</p>}
    </>
  );
}

export function RequestHandoverForm({ max }: { max: number }) {
  const [s, a, p] = useActionState(requestHandoverAction, {});
  return (
    <form action={a} className="grid gap-3 sm:grid-cols-[180px_1fr_auto] sm:items-end">
      <label className="text-xs font-semibold text-muted">
        Amount (Rs)
        <input
          name="amount"
          type="number"
          step="0.01"
          min="0.01"
          max={max / 100}
          inputMode="decimal"
          defaultValue={max > 0 ? max / 100 : ""}
          required
          className="field mt-1 font-bold tabular-nums"
        />
      </label>
      <label className="text-xs font-semibold text-muted">
        Note <span className="font-normal">(optional)</span>
        <input name="note" placeholder="e.g. Evening settle" className="field mt-1" />
      </label>
      <button disabled={p || max <= 0} className="btn btn-primary w-full sm:w-auto">
        {p ? <><span className="btn-spinner" />Sending...</> : <><Icon name="wallet" />Hand over to treasurer</>}
      </button>
      <div className="sm:col-span-3">
        <Msg s={s} done="Sent. The treasurer will confirm when they receive it." />
      </div>
    </form>
  );
}

export function ReceivedForm({ collectors }: { collectors: { id: string; name: string }[] }) {
  const [s, a, p] = useActionState(recordHandoverReceivedAction, {});
  return (
    <form action={a} className="grid gap-3 sm:grid-cols-3">
      <label className="text-xs font-semibold text-muted">
        Collector
        <select name="collectorId" required defaultValue="" className="field mt-1">
          <option value="" disabled>Select collector</option>
          {collectors.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </label>
      <label className="text-xs font-semibold text-muted">
        Amount (Rs)
        <input name="amount" type="number" step="0.01" min="0.01" inputMode="decimal" placeholder="0.00" required className="field mt-1 font-bold tabular-nums" />
      </label>
      <label className="text-xs font-semibold text-muted">
        Note <span className="font-normal">(optional)</span>
        <input name="note" placeholder="Optional reference" className="field mt-1" />
      </label>
      <button disabled={p} className="btn btn-primary sm:col-span-3 sm:w-fit">
        {p ? <><span className="btn-spinner" />Recording...</> : <><Icon name="check" />Record cash received</>}
      </button>
      <div className="sm:col-span-3">
        <Msg s={s} done="Cash handover recorded." />
      </div>
    </form>
  );
}

export function ResolveHandoverForm({ id }: { id: string }) {
  const [s, a, p] = useActionState(resolveHandoverAction, {});
  return (
    <form action={a} className="flex flex-wrap items-center gap-2 text-sm">
      <input type="hidden" name="id" value={id} />
      <input name="note" placeholder="Note (optional)" aria-label="Note" className="h-9 w-full rounded-xl border bg-card px-3 text-xs sm:w-36" />
      <button name="decision" value="CONFIRMED" disabled={p} className="btn btn-primary btn-sm flex-1 sm:flex-initial">
        <Icon name="check" />Confirm
      </button>
      <button name="decision" value="REJECTED" disabled={p} className="btn btn-secondary btn-sm flex-1 sm:flex-initial">
        <Icon name="x" />Reject
      </button>
      {s.error && <span className="w-full text-xs text-bad">{s.error}</span>}
    </form>
  );
}

export function ChequeButtons({ id, status }: { id: string; status: string }) {
  const [s, a, p] = useActionState(moveChequeAction, {});
  const [bouncing, setBouncing] = useState(false);
  const open = status === "RECEIVED" || status === "DEPOSITED";
  return (
    <form action={a} className="flex flex-wrap items-center gap-2 text-sm">
      <input type="hidden" name="id" value={id} />
      {!bouncing && status === "RECEIVED" && (
        <button name="step" value="deposit" disabled={p} className="btn btn-primary btn-sm">
          <Icon name="bank" />Mark deposited
        </button>
      )}
      {!bouncing && status === "DEPOSITED" && (
        <button name="step" value="clear" disabled={p} className="btn btn-primary btn-sm">
          <Icon name="check" />Mark cleared
        </button>
      )}
      {open && !bouncing && (
        <button type="button" onClick={() => setBouncing(true)} className="btn btn-danger btn-sm">
          Bounced
        </button>
      )}
      {open && bouncing && (
        <>
          <input name="reason" placeholder="Bounce reason" aria-label="Bounce reason" autoFocus className="h-9 w-40 rounded-xl border bg-card px-3 text-xs" />
          <button name="step" value="bounce" disabled={p} className="btn btn-danger-solid btn-sm">
            <Icon name="check" />Confirm bounced
          </button>
          <button type="button" onClick={() => setBouncing(false)} className="btn btn-ghost btn-sm">
            Cancel
          </button>
        </>
      )}
      {s.error && <span className="w-full text-xs text-bad">{s.error}</span>}
    </form>
  );
}

export function BankForm() {
  const [s, a, p] = useActionState(bankMoveAction, {});
  return (
    <form action={a} className="grid gap-3 sm:grid-cols-2">
      <label className="text-xs font-semibold text-muted">
        Transaction type
        <select name="type" className="field mt-1">
          <option value="DEPOSIT_CASH">Deposit cash into bank</option>
          <option value="WITHDRAWAL">Withdraw cash from bank</option>
        </select>
      </label>
      <label className="text-xs font-semibold text-muted">
        Amount (Rs)
        <input name="amount" type="number" step="0.01" min="0.01" inputMode="decimal" placeholder="0.00" required className="field mt-1 font-bold tabular-nums" />
      </label>
      <label className="text-xs font-semibold text-muted">
        Date
        <input name="date" type="date" className="field mt-1" />
      </label>
      <label className="text-xs font-semibold text-muted">
        Slip / reference
        <input name="reference" placeholder="Deposit slip or UTR" className="field mt-1" />
      </label>
      <button disabled={p} className="btn btn-primary sm:col-span-2 sm:w-fit">
        {p ? <><span className="btn-spinner" />Saving...</> : <><Icon name="bank" />Record transaction</>}
      </button>
      <div className="sm:col-span-2">
        <Msg s={s} done="Bank transaction recorded." />
      </div>
    </form>
  );
}

export function ExpenseForm({ categories }: { categories: { id: string; name: string }[] }) {
  const [s, a, p] = useActionState(addExpenseAction, {});
  const fileRef = useRef<HTMLInputElement>(null);
  const [fileMsg, setFileMsg] = useState<{ text: string; bad?: boolean } | null>(null);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget;
    const picked = input.files?.[0];
    if (!picked) return setFileMsg(null);
    const file = await compressImage(picked);
    const problem = validateBill(file);
    if (problem) {
      input.value = "";
      return setFileMsg({ text: problem, bad: true });
    }
    const dt = new DataTransfer();
    dt.items.add(file);
    input.files = dt.files;
    setFileMsg({ text: `${file.name} (${Math.max(1, Math.round(file.size / 1000))} KB) ready to attach.` });
  }

  return (
    <form action={a} className="grid gap-3.5 sm:grid-cols-2">
      <label className="text-xs font-semibold text-muted">
        Category <span className="text-bad">*</span>
        <select name="categoryId" required defaultValue="" className="field mt-1">
          <option value="" disabled>Select category</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </label>
      <label className="text-xs font-semibold text-muted">
        Amount (Rs) <span className="text-bad">*</span>
        <input name="amount" type="number" step="0.01" min="0.01" inputMode="decimal" placeholder="0.00" required className="field mt-1 font-bold tabular-nums" />
      </label>
      <label className="text-xs font-semibold text-muted sm:col-span-2">
        Description <span className="text-bad">*</span>
        <input name="description" placeholder="What was this spent on?" required className="field mt-1" />
      </label>
      <label className="text-xs font-semibold text-muted">
        Paid from
        <select name="paidFrom" className="field mt-1">
          <option value="CASH">Cash in hand</option>
          <option value="BANK">Bank account</option>
        </select>
      </label>
      <label className="text-xs font-semibold text-muted">
        Date paid
        <input name="paidOn" type="date" className="field mt-1" />
      </label>
      <label className="text-xs font-semibold text-muted">
        Vendor / paid to
        <input name="vendor" placeholder="Shop or person" className="field mt-1" />
      </label>
      <label className="text-xs font-semibold text-muted">
        Bill number
        <input name="billReference" placeholder="Invoice / receipt #" className="field mt-1" />
      </label>
      <label className="text-xs font-semibold text-muted sm:col-span-2">
        Photo or PDF of the bill <span className="font-normal">(optional, auto-compressed)</span>
        <input ref={fileRef} id="bill" name="bill" type="file" accept="image/*,application/pdf" onChange={onFile} className="mt-1 w-full text-sm" />
        {fileMsg && <span className={`mt-1 block text-xs font-medium ${fileMsg.bad ? "text-bad" : "text-good"}`}>{fileMsg.text}</span>}
      </label>
      <button disabled={p} className="btn btn-primary btn-lg w-full sm:col-span-2">
        {p ? <><span className="btn-spinner" />Saving expense...</> : <><Icon name="plus" />Add expense</>}
      </button>
      <div className="sm:col-span-2">
        <Msg s={s} done="Expense added." />
      </div>
    </form>
  );
}

export function CategoryForm() {
  const [s, a, p] = useActionState(createCategoryAction, {});
  return (
    <form action={a} className="flex flex-wrap items-center gap-2">
      <input name="name" placeholder="New category name" required className="field w-auto flex-1 min-w-[180px]" />
      <button disabled={p} className="btn btn-secondary btn-sm">
        {p ? <span className="btn-spinner" /> : <Icon name="plus" />}Add category
      </button>
      <Msg s={s} done="Category added." />
    </form>
  );
}

export function VoidExpenseForm({ id }: { id: string }) {
  const [s, a, p] = useActionState(voidExpenseAction, {});
  return (
    <form action={a}>
      <ConfirmVoid pending={p} error={s.error}>
        <input type="hidden" name="id" value={id} />
      </ConfirmVoid>
    </form>
  );
}
