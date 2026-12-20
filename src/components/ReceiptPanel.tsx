import { formatMoney, formatReceiptDate } from "@/modules/receipts/format";
import { getHouseholdReceipt } from "@/modules/receipts/service";
import { db } from "@/lib/db";
import { WhatsAppButton } from "./WhatsAppButton";
import { Icon } from "./ui/Icon";
import { btn } from "./ui/btn";

/**
 * The receipt strip on a household page. A receipt exists once the household has paid in full, and is replaced
 * automatically if a payment is voided. `canShare` is false for read-only roles: they may view and download, not send.
 */
export async function ReceiptPanel({ householdId, festivalId, canShare }: { householdId: string; festivalId: string; canShare: boolean }) {
  const r = await getHouseholdReceipt(householdId, festivalId);
  if (!r) return null;
  const household = r.status === "ISSUED" && canShare ? await db.household.findUnique({ where: { id: householdId }, select: { phone: true, headName: true } }) : null;

  if (r.status === "CANCELLED") {
    return (
      <p className="flex items-start gap-2 rounded-2xl bg-subtle px-3.5 py-3 text-xs text-muted">
        <Icon name="receipt" className="mt-0.5 h-4 w-4 shrink-0 fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:1.8]" />
        <span>
          Receipt {r.number} was cancelled{r.cancelReason ? ` (${r.cancelReason})` : ""}. A new one is issued when the household has paid in full again.
        </span>
      </p>
    );
  }

  return (
    <section aria-label="Receipt" className="space-y-3 rounded-2xl border border-good/30 bg-good-bg p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-card text-good">
            <Icon name="receipt" className="h-5 w-5 fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:1.8]" />
          </span>
          <div>
            <p className="text-sm font-extrabold text-good">Receipt ready</p>
            <p className="text-xs text-muted">
              {r.number} · {formatMoney(r.amount)} · issued {formatReceiptDate(r.issuedAt)}
            </p>
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <a href={`/api/receipts/${r.id}/pdf`} className={btn("primary", "sm")}>
          <Icon name="download" />Download PDF
        </a>
        <a href={`/r/${r.token}`} target="_blank" rel="noopener noreferrer" className={btn("secondary", "sm")}>
          <Icon name="eye" />View
        </a>
        {household && <WhatsAppButton token={r.token} number={r.number} amount={formatMoney(r.amount)} phone={household.phone} name={household.headName} className={btn("secondary", "sm")} />}
      </div>
      {household && <p className="text-xs text-muted">The receipt link in the message works until this festival is closed.</p>}
    </section>
  );
}
