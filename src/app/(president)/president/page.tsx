import Link from "next/link";
import { ChartCard, Donut, HBars, LineArea, VBars } from "@/components/charts";
import { FestivalPicker, resolveFestival } from "@/components/ReportView";
import { Icon } from "@/components/ui/Icon";
import { Kpi } from "@/components/ui/Kpi";
import { btn } from "@/components/ui/btn";
import { WelcomeHeader } from "@/components/WelcomeHeader";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatINR } from "@/lib/money";
import { getOverview } from "@/modules/reports/overview";

export default async function PresidentOverview({ searchParams }: { searchParams: Promise<{ festival?: string }> }) {
  const user = await requireRole("PRESIDENT");
  const sp = await searchParams;
  const [festivals, festival] = await Promise.all([
    db.festival.findMany({ orderBy: { year: "desc" } }),
    resolveFestival(sp.festival),
  ]);

  if (!festival) {
    return (
      <div className="space-y-5">
        <WelcomeHeader name={user.name} subtitle="Read-only oversight" />
        <div className="card p-6">
          <h2 className="text-lg font-bold">No festival data yet</h2>
          <p className="mt-1 text-sm text-muted">Collections, expenses, and reports will appear here once the admin creates a festival.</p>
        </div>
      </div>
    );
  }

  const o = await getOverview(festival.id);
  const b = o.dash.balances;
  const pct = o.dash.pledged > 0 ? Math.round((b.collectedTotal / o.dash.pledged) * 100) : 0;
  const a = o.attention;
  const alerts: { text: string; href: string }[] = [];
  if (a.pendingHandovers > 0) alerts.push({ text: `${formatINR(a.pendingHandovers)} in handovers waiting for the treasurer`, href: `/president/reports/collectors?festival=${festival.id}` });
  if (a.chequeCount > 0) alerts.push({ text: `${a.chequeCount} cheque${a.chequeCount === 1 ? "" : "s"} (${formatINR(a.chequeAmount)}) not yet cleared`, href: `/president/reports/cheques?festival=${festival.id}` });
  for (const h of a.holdingCollectors) alerts.push({ text: `${h.name} holds ${formatINR(h.holding)} in cash`, href: `/president/reports/collectors?festival=${festival.id}` });
  if (a.withoutPromise > 0) alerts.push({ text: `${a.withoutPromise} households have no promise yet`, href: `/president/reports/pending?festival=${festival.id}` });

  return (
    <div className="space-y-5">
      <WelcomeHeader
        name={user.name}
        subtitle={`${festival.name} · ${festival.status === "ACTIVE" ? "Collection in progress" : festival.status === "CLOSED" ? "Closed" : "Draft"} · Read-only`}
      >
        <Link href={`/president/reports?festival=${festival.id}`} className={btn("primary")}><Icon name="chart" />Open reports</Link>
      </WelcomeHeader>

      {festivals.length > 1 && <FestivalPicker festivals={festivals} current={festival.id} />}

      <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5" aria-label="Key figures">
        <Kpi label="Total fund" value={formatINR(b.netFund)} hint={`Cash ${formatINR(b.cashInHand)} · Bank ${formatINR(b.bank)}`} />
        <Kpi label="Collected" value={formatINR(b.collectedTotal)} hint={`${pct}% of ${formatINR(o.dash.pledged)} promised`} />
        <Kpi label="Other sources" value={formatINR(b.otherIncome)} hint="Interest, sponsorship..." />
        <Kpi label="Spent" value={formatINR(b.spentTotal)} hint={b.collectedTotal > 0 ? `${Math.round((b.spentTotal / b.collectedTotal) * 100)}% of collected` : undefined} />
        <Kpi
          label="Still to collect"
          value={formatINR(o.dash.stillToCollect)}
          tone={o.dash.stillToCollect > 0 ? "warn" : undefined}
          hint={`${o.dash.pledgeCount} households promised`}
          className="col-span-2 lg:col-span-1"
        />
      </section>

      {/* Area Collection Bar Chart + Area Share Pie/Donut Chart */}
      <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <ChartCard title="Collected by area" hint="Total collected next to what is still unpaid in each area">
          <HBars series={["Collected", "Not yet paid"]} rows={o.areas.map((x) => ({ label: x.label, values: [x.collected, x.unpaid] }))} />
        </ChartCard>
        <ChartCard title="Area share of collection" hint="Proportion of total amount collected per area">
          <Donut centerLabel="collected" slices={o.areas.map((x) => ({ label: x.label, value: x.collected }))} />
        </ChartCard>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <ChartCard title="How people paid">
          <Donut centerLabel="collected" slices={o.modes} />
        </ChartCard>
        <ChartCard title="Where the money went" hint="Expenses by category">
          <Donut centerLabel="spent" slices={o.expenses} />
        </ChartCard>
        <ChartCard title="Year by year" hint="Collected and spent in each festival">
          <VBars series={["Collected", "Spent"]} groups={o.perYear} />
        </ChartCard>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <ChartCard title="Collection over time" hint="Running total of payments received">
          <LineArea points={o.timeline} />
        </ChartCard>
        <ChartCard title="Needs attention">
          {alerts.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">Everything looks clean right now.</p>
          ) : (
            <ul className="space-y-2.5 text-sm">
              {alerts.map((x) => (
                <li key={x.text} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-warn-bg p-3 text-warn">
                  <span className="min-w-0 flex-1 font-medium">{x.text}</span>
                  <Link href={x.href} className={btn("secondary", "sm")}>Review<Icon name="arrow" /></Link>
                </li>
              ))}
            </ul>
          )}
        </ChartCard>
      </div>
    </div>
  );
}
