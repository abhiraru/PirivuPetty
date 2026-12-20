import Link from "next/link";
import { CallButton } from "@/components/CallButton";
import { ChartCard, Donut, HBars, LineArea, StatusBar } from "@/components/charts";
import { Avatar } from "@/components/ui/Avatar";
import { Icon } from "@/components/ui/Icon";
import { Kpi } from "@/components/ui/Kpi";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { StatusChip } from "@/components/ui/StatusChip";
import { btn } from "@/components/ui/btn";
import { WelcomeHeader } from "@/components/WelcomeHeader";
import { requireRole } from "@/lib/auth";
import { formatINR } from "@/lib/money";
import { getCollectorDashboard } from "@/modules/collections/dashboard";
import { getActiveFestival } from "@/modules/festivals/queries";

const STATUS_COLOR: Record<string, string> = {
  "Paid in full": "var(--good)",
  "Partly paid": "var(--c2)",
  "Not paid": "var(--bad)",
  "No promise yet": "var(--c6)",
  "Paid, no promise": "var(--c1)",
  Declined: "var(--c3)",
};
const FILTERABLE = ["Paid in full", "Partly paid", "Not paid", "No promise yet"];

export default async function CollectorHome() {
  const user = await requireRole("COLLECTOR");
  const festival = await getActiveFestival();
  if (!festival) {
    return (
      <div className="space-y-4">
        <WelcomeHeader name={user.name} />
        <div className="card p-6">
          <h2 className="text-lg font-bold">No festival is active right now</h2>
          <p className="mt-1 text-sm text-muted">The admin needs to activate a festival before collections can start.</p>
        </div>
      </div>
    );
  }

  const { overview: o, summary, areaNames, hasAreas } = await getCollectorDashboard(user, festival);

  if (!hasAreas) {
    return (
      <div className="space-y-4">
        <WelcomeHeader name={user.name} subtitle={festival.name} />
        <div className="card p-6">
          <h2 className="text-lg font-bold">You have no area yet</h2>
          <p className="mt-1 text-sm text-muted">Ask the admin to assign you an area. Your collection figures will appear here.</p>
        </div>
      </div>
    );
  }

  const online = o.byMode.find((m) => m.label === "Online")?.value ?? 0;
  return (
    <div className="space-y-5">
      <WelcomeHeader name={user.name} subtitle={`${festival.name} · ${areaNames.join(", ")}`}>
        <Link href="/collector/households?status=Still%20owes" className={btn("primary")}><Icon name="plus" />Record payment</Link>
        <Link href="/collector/households/new" className={btn("secondary")}><Icon name="users" />Add household</Link>
      </WelcomeHeader>

      {/* Hero Collection Progress Card */}
      <section aria-label="Your collection so far" className="grid gap-5 rounded-[22px] bg-hero p-5 text-hero-fg sm:p-6 md:grid-cols-[1.25fr_1fr]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider opacity-75">Collected so far</p>
          <p className="my-1 text-4xl font-extrabold tabular-nums tracking-tight sm:text-5xl">{formatINR(o.collected)}</p>
          <div className="mt-3 flex flex-wrap gap-2.5">
            <div className="min-w-[8.5rem] rounded-2xl bg-[var(--hero-soft)] px-3.5 py-2.5">
              <p className="text-xs opacity-75">Still to collect</p>
              <p className="text-lg font-bold tabular-nums text-accent">{formatINR(o.pending)}</p>
            </div>
            <div className="min-w-[8.5rem] rounded-2xl bg-[var(--hero-soft)] px-3.5 py-2.5">
              <p className="text-xs opacity-75">Cash with you</p>
              <p className="text-lg font-bold tabular-nums">{formatINR(summary.holding)}</p>
            </div>
            <div className="min-w-[8.5rem] rounded-2xl bg-[var(--hero-soft)] px-3.5 py-2.5">
              <p className="text-xs opacity-75">Online collected</p>
              <p className="text-lg font-bold tabular-nums">{formatINR(online)}</p>
            </div>
            <div className="min-w-[7rem] rounded-2xl bg-[var(--hero-soft)] px-3.5 py-2.5">
              <p className="text-xs opacity-75">Households</p>
              <p className="text-lg font-bold tabular-nums">{o.households}</p>
            </div>
          </div>
        </div>
        <div className="self-center rounded-2xl bg-[var(--hero-soft)] p-4">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-xs font-semibold opacity-80">Target progress</p>
            <p className="text-xl font-extrabold tabular-nums">{o.progressPct}%</p>
          </div>
          <div className="my-2.5 h-2.5 overflow-hidden rounded-full bg-white/15" role="progressbar" aria-valuenow={o.progressPct} aria-valuemin={0} aria-valuemax={100} aria-label="Share of promises collected">
            <div className="h-full rounded-full bg-accent" style={{ width: `${o.progressPct}%` }} />
          </div>
          <p className="text-xs opacity-80">
            {formatINR(o.collected)} of {formatINR(o.promised)} promised · {o.pendingHouseholds} household{o.pendingHouseholds === 1 ? "" : "s"} owe
          </p>
        </div>
      </section>

      {/* Cash with you Action Banner (immediate visibility on phone & laptop) */}
      {summary.holding > 0 && (
        <section className="card flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-warn-bg text-warn">
              <Icon name="wallet" className="h-5 w-5 fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:1.9]" />
            </span>
            <div>
              <p className="text-xs font-semibold text-muted">Cash currently with you</p>
              <p className="text-lg font-extrabold tabular-nums">{formatINR(summary.holding)}</p>
            </div>
          </div>
          <Link href="/collector/handover" className={btn("primary", "sm")}>
            Hand over to treasurer<Icon name="arrow" />
          </Link>
        </section>
      )}

      {/* Action-First: Who Still Owes (moved above charts so mobile collectors see their visit queue immediately) */}
      <div className="grid gap-5 lg:grid-cols-[1.45fr_1fr]">
        <section className="card space-y-4 p-5" aria-labelledby="owes-h">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 id="owes-h" className="text-base font-extrabold">Up next · Who still owes</h2>
              <p className="text-xs text-muted">Largest pending balances first</p>
            </div>
            {o.pendingHouseholds > o.topPending.length && (
              <Link href="/collector/households?status=Still%20owes" className={btn("ghost", "sm")}>
                See all {o.pendingHouseholds}<Icon name="arrow" />
              </Link>
            )}
          </div>
          {o.topPending.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">Nobody owes anything right now.</p>
          ) : (
            <ul className="divide-y">
              {o.topPending.map((p) => (
                <li key={p.id} className="space-y-2.5 py-3.5 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <Avatar name={p.name} />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link href={`/collector/households/${p.id}`} className="truncate font-bold hover:underline">
                            {p.name}
                          </Link>
                          <StatusChip status={p.paid > 0 ? "Partly paid" : "Not paid"} />
                        </div>
                        <p className="truncate text-xs text-muted">{p.area}{p.phone ? ` · ${p.phone}` : ""}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-muted">Balance</p>
                      <p className="font-extrabold tabular-nums text-warn">{formatINR(p.balance)}</p>
                    </div>
                  </div>
                  <ProgressBar paid={p.paid} pledged={p.pledge} label={`${p.name} collection progress`} />
                  <div className="flex flex-wrap gap-2 pt-0.5">
                    <Link href={`/collector/households/${p.id}#record-payment`} className={btn("primary", "sm", "flex-1 sm:flex-initial")}>
                      <Icon name="plus" />Record payment
                    </Link>
                    {p.phone && <CallButton phone={p.phone} name={p.name} />}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Right column on laptop (secondary summary + attention + mode split) */}
        <div className="space-y-5">
          {o.noPromise > 0 && (
            <section className="card p-4" aria-labelledby="attn-h">
              <h2 id="attn-h" className="mb-2.5 text-sm font-extrabold">Needs your attention</h2>
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-warn-bg p-3.5 text-sm text-warn">
                <span className="font-semibold">{o.noPromise} household{o.noPromise === 1 ? " has" : "s have"} no promise yet</span>
                <Link href="/collector/households?status=No%20promise%20yet" className={btn("secondary", "sm")}>
                  Set promises<Icon name="arrow" />
                </Link>
              </div>
            </section>
          )}

          <section className="grid grid-cols-2 gap-3" aria-label="Key figures">
            <Kpi label="Promised" value={formatINR(o.promised)} hint={`${o.promisedHouseholds} promised`} />
            <Kpi label="Collected" value={formatINR(o.collected)} hint={o.byMode.length ? o.byMode.map((m) => m.label).join(" · ") : "Nothing yet"} />
            <Kpi label="Pending" value={formatINR(o.pending)} tone={o.pending > 0 ? "warn" : undefined} hint={`${o.pendingHouseholds} owe`} />
            <Kpi label="Cash with you" value={formatINR(summary.holding)} hint="Not yet handed over" />
            <Kpi label="Online collected" value={formatINR(online)} hint="Straight to the bank, nothing to hand over" />
          </section>

          <ChartCard title="How people paid">
            <Donut centerLabel="collected" slices={o.byMode} />
          </ChartCard>
        </div>
      </div>

      {/* Detailed Analytics: collapsed on phone for speed, open by default on md+ via responsive layout */}
      <details className="card group p-5 open:space-y-5" open>
        <summary className="cursor-pointer list-none font-bold flex items-center justify-between">
          <span>Area progress &amp; 14-day trend</span>
          <span className="text-xs font-semibold text-muted group-open:hidden">Show charts</span>
          <span className="hidden text-xs font-semibold text-muted group-open:inline">Hide charts</span>
        </summary>
        <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
          <ChartCard title="Collected and pending by area" hint="What households paid, next to what is still unpaid">
            <HBars series={["Collected", "Pending"]} rows={o.byArea.map((a) => ({ label: a.area, values: [a.collected, a.pending] }))} />
          </ChartCard>
          <ChartCard title="Household status" hint={`${o.households} households in your areas`}>
            <StatusBar
              items={o.status.map((s) => ({
                label: s.label,
                count: s.count,
                color: STATUS_COLOR[s.label] ?? "var(--c6)",
                href: FILTERABLE.includes(s.label) ? `/collector/households?status=${encodeURIComponent(s.label)}` : undefined,
              }))}
            />
          </ChartCard>
        </div>
        <ChartCard title="Collection over the last 14 days" hint="Running total of payments in your areas">
          <LineArea points={o.trend} />
        </ChartCard>
      </details>
    </div>
  );
}
