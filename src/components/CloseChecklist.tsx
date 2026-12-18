import { formatINR } from "@/lib/money";
import { closeReadiness } from "@/modules/festivals/close";
import { CloseButton } from "./CloseForms";
import { StatusChip } from "./ui/StatusChip";

const diffText = (n: number | null) => (n === null ? "" : n === 0 ? "matches" : `${n > 0 ? "+" : "-"}${formatINR(Math.abs(n))}`);

/** Year-end checklist for the active festival. Anyone can read it; only the admin gets the Close button. */
export async function CloseChecklist({ festival, canClose }: { festival: { id: string; name: string }; canClose: boolean }) {
  const { balances: b, blockers, recon } = await closeReadiness(festival.id);
  const ready = blockers.length === 0;

  return (
    <section className="card space-y-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-extrabold">Year-end close checklist · {festival.name}</h3>
        <StatusChip status={ready ? "Confirmed" : "Pending"} label={ready ? "Ready to close" : `${blockers.length} blocker${blockers.length === 1 ? "" : "s"}`} />
      </div>

      {ready ? (
        <p className="rounded-xl bg-good-bg px-3.5 py-2.5 text-sm font-medium text-good">
          All collector cash is handed over, every cheque is settled, and the closing check is done.
        </p>
      ) : (
        <div className="rounded-xl bg-bad-bg p-3.5 text-sm text-bad">
          <p className="font-bold">Resolve before closing:</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5">
            {blockers.map((x) => <li key={x}>{x}</li>)}
          </ul>
        </div>
      )}

      <div className="rounded-2xl bg-subtle p-4 text-sm">
        <p className="font-bold">Closing check</p>
        {recon.entered ? (
          <ul className="mt-1.5 space-y-1 text-muted">
            <li>
              Cash: app says <b className="text-fg tabular-nums">{formatINR(b.cashInHand)}</b>, counted{" "}
              <b className="text-fg tabular-nums">{formatINR(recon.counts.countedCash!)}</b> ({diffText(recon.cashDiff)})
            </li>
            <li>
              Bank: app says <b className="text-fg tabular-nums">{formatINR(b.bank)}</b>, statement{" "}
              <b className="text-fg tabular-nums">{formatINR(recon.counts.countedBank!)}</b> ({diffText(recon.bankDiff)})
            </li>
            {recon.counts.note && <li>Note: {recon.counts.note}</li>}
            {recon.at && <li className="text-xs">Entered {recon.at.toLocaleString("en-IN")}</li>}
          </ul>
        ) : (
          <p className="mt-1 text-muted">Not done yet. The treasurer enters the cash counted and bank statement balance on the Year-end page.</p>
        )}
      </div>

      <p className="text-sm text-muted">
        If closed now, next year starts with <b className="text-fg tabular-nums">{formatINR(b.cashInHand)}</b> cash in hand and{" "}
        <b className="text-fg tabular-nums">{formatINR(b.bank)}</b> in the bank.
        {b.cashInHand > 0 && " To start with it all in the bank, deposit the cash first (Treasurer → Bank)."}
      </p>

      {canClose ? (
        <CloseButton id={festival.id} disabled={!ready} />
      ) : (
        <p className="text-xs text-muted">Only the admin can close the festival.</p>
      )}
    </section>
  );
}
