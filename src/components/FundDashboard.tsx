import Link from "next/link";
import { formatINR } from "@/lib/money";
import { getActiveFestival } from "@/modules/festivals/queries";
import { getDashboard } from "@/modules/treasury/queries";
import { Avatar } from "./ui/Avatar";
import { Icon } from "./ui/Icon";
import { Kpi } from "./ui/Kpi";
import { btn } from "./ui/btn";

/** Fund summary. `header` goes above it; `renderTasks` renders the action inbox right below the hero (treasurer only). */
export async function FundDashboard({ header, renderTasks }: { header?: React.ReactNode; renderTasks?: (festivalId: string) => React.ReactNode } = {}) {
  const festival = await getActiveFestival();
  if (!festival) {
    return (
      <div className="space-y-5">
        {header}
        <div className="card p-6">
          <h2 className="text-lg font-bold">No festival is active right now</h2>
          <p className="mt-1 text-sm text-muted">The admin needs to create and activate a festival before collections can start.</p>
        </div>
      </div>
    );
  }
  const d = await getDashboard(festival.id);
  const b = d.balances;
  const pct = d.pledged > 0 ? Math.min(100, Math.round((b.collectedTotal / d.pledged) * 100)) : 0;
  const waiting = d.holdings.reduce((s, h) => s + h.pending, 0);

  // "Where the money sits" allocation across positive pools (bank, cash in hand, collector holdings).
  const bankPos = Math.max(0, b.bank);
  const cashPos = Math.max(0, b.cashInHand);
  const collPos = Math.max(0, b.totalWithCollectors);
  const poolTotal = bankPos + cashPos + collPos;
  const bankShare = poolTotal > 0 ? Math.round((bankPos / poolTotal) * 100) : 0;
  const cashShare = poolTotal > 0 ? Math.round((cashPos / poolTotal) * 100) : 0;
  const collShare = poolTotal > 0 ? Math.max(0, 100 - bankShare - cashShare) : 0;

  return (
    <div className="space-y-5">
      {header}

      {/* Hero Liquidity & Allocation Card */}
      <section className="space-y-5 rounded-[22px] bg-hero p-5 text-hero-fg sm:p-6">
        <div className="grid gap-5 md:grid-cols-[1.3fr_1fr]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider opacity-75">{festival.name} · Net available fund</p>
            <p className="my-1 text-4xl font-extrabold tabular-nums tracking-tight sm:text-5xl">{formatINR(b.netFund)}</p>
            <div className="mt-3 flex flex-wrap gap-2.5">
              {(
                [
                  ["Cash in hand", b.cashInHand],
                  ["In bank", b.bank],
                  ["Spent", b.spentTotal],
                ] as const
              ).map(([l, v]) => (
                <div key={l} className="min-w-[8.5rem] rounded-2xl bg-[var(--hero-soft)] px-3.5 py-2.5">
                  <p className="text-xs opacity-75">{l}</p>
                  <p className="text-lg font-bold tabular-nums">{formatINR(v)}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="self-center rounded-2xl bg-[var(--hero-soft)] p-4">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-xs font-semibold opacity-80">Collected vs. promised</p>
              <p className="text-xl font-extrabold tabular-nums">{pct}%</p>
            </div>
            <p className="mt-0.5 text-sm font-bold tabular-nums">
              {formatINR(b.collectedTotal)} <span className="font-normal opacity-75">of {formatINR(d.pledged)}</span>
            </p>
            <div className="my-2.5 h-2.5 overflow-hidden rounded-full bg-white/15" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Share of promises collected">
              <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
            </div>
            <p className="text-xs opacity-80">{formatINR(d.stillToCollect)} still to come in</p>
          </div>
        </div>

        {poolTotal > 0 && (
          <div className="border-t border-[var(--hero-soft)] pt-4">
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-xs opacity-85">
              <span className="font-semibold">Where the money is ({formatINR(poolTotal)})</span>
              <span className="tabular-nums">
                Bank {bankShare}% · Cash in hand {cashShare}% · With collectors {collShare}%
              </span>
            </div>
            <div className="flex h-2.5 gap-0.5 overflow-hidden rounded-full bg-white/10" role="img" aria-label={`Bank ${bankShare}%, Cash ${cashShare}%, Collectors ${collShare}%`}>
              {bankShare > 0 && <span style={{ width: `${bankShare}%`, background: "#5bd3a4" }} title={`In bank: ${formatINR(bankPos)}`} />}
              {cashShare > 0 && <span style={{ width: `${cashShare}%`, background: "var(--accent)" }} title={`Cash in hand: ${formatINR(cashPos)}`} />}
              {collShare > 0 && <span style={{ width: `${collShare}%`, background: "#7dd3fc" }} title={`With collectors: ${formatINR(collPos)}`} />}
            </div>
          </div>
        )}
      </section>

      {/* Priority Action Inbox (shown right below Hero for Treasurer) */}
      {renderTasks?.(festival.id)}

      {/* Key Financial Figures */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5" aria-label="Key figures">
        <Kpi label="Promised" value={formatINR(d.pledged)} hint={`${d.pledgeCount} households`} />
        <Kpi label="Still to collect" value={formatINR(d.stillToCollect)} tone={d.stillToCollect > 0 ? "warn" : undefined} />
        <Kpi label="Other income" value={formatINR(b.otherIncome)} hint="Interest, sponsorship..." />
        <Kpi label="Cheques not cleared" value={formatINR(b.chequesNotCleared)} hint="Counts once cleared" />
        <Kpi
          label="Cash with collectors"
          value={formatINR(b.totalWithCollectors)}
          hint={waiting > 0 ? `${formatINR(waiting)} awaiting confirmation` : "All settled or in progress"}
          tone={b.totalWithCollectors > 0 ? "warn" : undefined}
        />
      </section>

      {/* Collector Cash Holdings Breakdown */}
      <section className="card overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b px-5 py-3.5">
          <h3 className="text-sm font-extrabold">Cash with collectors</h3>
          <Link href="/treasurer/handovers" className={btn("ghost", "sm")}>
            Handovers<Icon name="arrow" />
          </Link>
        </div>
        {d.holdings.length === 0 ? (
          <p className="p-5 text-sm text-muted">All collector cash has been handed over.</p>
        ) : (
          <ul className="divide-y text-sm">
            {d.holdings.map((h) => (
              <li key={h.collectorId} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                <div className="flex items-center gap-3">
                  <Avatar name={h.name} size="sm" />
                  <span className="font-bold">{h.name}</span>
                </div>
                <div className="flex items-center gap-2 tabular-nums">
                  {h.pending > 0 && (
                    <span className="rounded-full bg-warn-bg px-2.5 py-0.5 text-xs font-bold text-warn">
                      {formatINR(h.pending)} waiting
                    </span>
                  )}
                  <span className="font-extrabold">{formatINR(h.holding)}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
