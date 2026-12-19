import Link from "next/link";
import { AutoSelect } from "@/components/ui/AutoSelect";
import { Segmented } from "@/components/ui/Segmented";
import { formatINR } from "@/lib/money";
import { PAGE_SIZES, paginate, parsePage, parseSize } from "@/lib/pagination";
import type { SessionUser } from "@/lib/permissions";
import { listAreasWithCounts } from "@/modules/areas/queries";
import { assignedAreaIds } from "@/modules/collections/access";
import { collectorSummary, listWorkHouseholds } from "@/modules/collections/queries";
import { filterByStatus, summarize, WORK_STATUSES } from "@/modules/collections/workList";
import { getActiveFestival } from "@/modules/festivals/queries";
import { CallButton } from "./CallButton";
import { PageHeader } from "./PageHeader";
import { Pager } from "./Pager";
import { Icon } from "./ui/Icon";
import { ProgressBar } from "./ui/ProgressBar";
import { StatusChip } from "./ui/StatusChip";
import { btn } from "./ui/btn";

type SP = { q?: string; area?: string; status?: string; page?: string; size?: string };

function chipHref(listPath: string, params: SP, status?: string) {
  const q = new URLSearchParams();
  if (params.q) q.set("q", params.q);
  if (params.area) q.set("area", params.area);
  if (params.size) q.set("size", params.size);
  if (status) q.set("status", status);
  const s = q.toString();
  return s ? `${listPath}?${s}` : listPath;
}

/**
 * Households to work on (or inspect in read-only mode) in the active festival, paged.
 * Collectors see only their assigned areas.
 */
export async function WorkListPage({
  user,
  basePath,
  listPath,
  params,
  readOnly = user.role === "PRESIDENT",
}: {
  user: SessionUser;
  basePath: string;
  listPath: string;
  params: SP;
  readOnly?: boolean;
}) {
  const festival = await getActiveFestival();
  if (!festival) {
    return (
      <div className="card p-6">
        <p className="text-sm text-muted">No festival is active right now.</p>
      </div>
    );
  }

  const areaIds = user.role === "COLLECTOR" ? await assignedAreaIds(festival.id, user.id) : undefined;
  const [all, allAreas, summary] = await Promise.all([
    listWorkHouseholds({ festivalId: festival.id, festivalYear: festival.year, areaIds, areaId: params.area, q: params.q }),
    listAreasWithCounts(),
    user.role === "COLLECTOR" ? collectorSummary(festival.id, user.id) : Promise.resolve(null),
  ]);
  const areas = areaIds ? allAreas.filter((a) => areaIds.includes(a.id)) : allAreas;

  const matching = filterByStatus(all, params.status);
  const totals = summarize(matching);
  const size = parseSize(params.size);
  const w = paginate(matching.length, parsePage(params.page), size);
  const rows = matching.slice(w.skip, w.skip + w.size);
  const filtered = !!(params.q || params.area || params.status);

  const keep: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(params)) if (v && k !== "page") keep[k] = v;

  const chips = [{ label: "All", value: undefined }, ...WORK_STATUSES.map((s) => ({ label: s, value: s }))];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Households"
        subtitle={`${festival.name} · ${totals.count} household${totals.count === 1 ? "" : "s"}${filtered ? " match" : ""} · promised ${formatINR(totals.pledged)} · paid ${formatINR(totals.paid)}`}
      >
        {!readOnly && user.role === "COLLECTOR" && (
          <Link href="/collector/households/new" className={btn("primary")}>
            <Icon name="plus" />Add household
          </Link>
        )}
      </PageHeader>

      {summary && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="card p-3.5">
            <p className="text-xs text-muted">Collected</p>
            <p className="mt-0.5 text-base font-extrabold tabular-nums">{formatINR(summary.total)}</p>
          </div>
          <div className="card p-3.5">
            <p className="text-xs text-muted">Cash (in hand)</p>
            <p className="mt-0.5 text-base font-extrabold tabular-nums">{formatINR(summary.cash)}</p>
          </div>
          <div className="card p-3.5">
            <p className="text-xs text-muted">Cheque / online</p>
            <p className="mt-0.5 text-base font-extrabold tabular-nums">{formatINR(summary.cheque + summary.online)}</p>
          </div>
          <div className="card p-3.5">
            <p className="text-xs text-muted">Cash still with you</p>
            <p className={`mt-0.5 text-base font-extrabold tabular-nums ${summary.holding > 0 ? "text-warn" : "text-good"}`}>
              {formatINR(summary.holding)}
            </p>
          </div>
        </div>
      )}

      {areaIds && areaIds.length === 0 && (
        <div className="card p-4 text-sm text-muted">You have no area assigned yet. Ask the admin.</div>
      )}

      {/* 1-Tap Status Filter Chips + Search Bar */}
      <div className="card space-y-3 p-4">
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5" role="navigation" aria-label="Filter by payment status">
          {chips.map((c) => {
            const on = (params.status ?? "") === (c.value ?? "");
            return (
              <Link
                key={c.label}
                href={chipHref(listPath, params, c.value)}
                aria-current={on ? "page" : undefined}
                className={`inline-flex min-h-[38px] shrink-0 items-center rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  on ? "bg-primary text-primary-fg" : "border bg-subtle text-muted hover:bg-subtle-2 hover:text-fg"
                }`}
              >
                {c.label}
              </Link>
            );
          })}
        </div>

        <form className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_auto_auto]" aria-label="Household filters">
          {params.status && <input type="hidden" name="status" value={params.status} />}
          <label className="text-xs font-semibold text-muted">
            Search
            <input name="q" defaultValue={params.q} placeholder="Name, address or phone" className="field mt-1" />
          </label>
          {areas.length > 1 && (
            <label className="text-xs font-semibold text-muted">
              Area
              <AutoSelect name="area" defaultValue={params.area ?? ""}>
                <option value="">All areas</option>
                {areas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </AutoSelect>
            </label>
          )}
          <div className="text-xs font-semibold text-muted">
            Rows per page
            <div className="mt-1">
              <Segmented name="size" label="Rows per page" value={String(size)} options={PAGE_SIZES.map((n) => ({ value: String(n), label: String(n) }))} />
            </div>
          </div>
          <div className="flex items-end gap-2">
            <button className="btn btn-primary btn-sm">Search</button>
            {filtered && <Link href={listPath} className={btn("secondary", "sm")}>Reset</Link>}
          </div>
        </form>
      </div>

      {rows.length === 0 ? (
        <div className="card p-6 text-center text-sm text-muted">
          {filtered ? "No households match these filters." : "No households to show."}
        </div>
      ) : (
        <>
          {/* Mobile Card View (< md) */}
          <ul className="space-y-3 md:hidden">
            {rows.map((r) => (
              <li key={r.id} className="card space-y-3 p-4">
                <Link href={`${basePath}/households/${r.id}`} className="group flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-bold text-fg transition group-hover:text-link">{r.headName}</p>
                    <p className="text-xs text-muted">
                      {r.areaName} · {r.address}
                      {r.lastYear && ` · ${r.lastYear.year}: ${formatINR(r.lastYear.amount)}`}
                    </p>
                  </div>
                  <StatusChip status={r.status} />
                </Link>

                <ProgressBar paid={r.paid} pledged={r.pledge} label={`${r.headName} collection progress`} />

                {(!readOnly || r.phone) && (
                  <div className="flex flex-wrap gap-2 pt-0.5">
                    {!readOnly && (
                      <Link href={`${basePath}/households/${r.id}#record-payment`} className={btn("primary", "sm", "flex-1")}>
                        <Icon name="plus" />Record payment
                      </Link>
                    )}
                    {r.phone && <CallButton phone={r.phone} name={r.headName} />}
                  </div>
                )}
              </li>
            ))}
          </ul>

          {/* Laptop / Tablet Table View (md+) */}
          <div className="card hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-subtle text-xs font-bold uppercase tracking-wider text-muted">
                <tr>
                  <th className="px-4 py-3">Household</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 min-w-[190px]">Progress</th>
                  <th className="px-4 py-3 text-right">Balance</th>
                  {(!readOnly || rows.some((r) => r.phone)) && <th className="px-4 py-3 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y">
                {rows.map((r) => (
                  <tr key={r.id} className="group transition hover:bg-subtle/70">
                    <td className="px-4 py-3">
                      <Link href={`${basePath}/households/${r.id}`} className="block">
                        <span className="inline-flex items-center gap-1 font-bold text-fg transition group-hover:text-link">
                          {r.headName}
                          <Icon name="arrow" className="h-3.5 w-3.5 opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100 fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:2]" />
                        </span>
                        <p className="text-xs text-muted">
                          {r.areaName} · {r.address}{r.phone ? ` · ${r.phone}` : ""}
                          {r.lastYear && ` · ${r.lastYear.year}: ${formatINR(r.lastYear.amount)}`}
                        </p>
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <StatusChip status={r.status} />
                    </td>
                    <td className="px-4 py-3">
                      <ProgressBar paid={r.paid} pledged={r.pledge} label={`${r.headName} collection progress`} />
                    </td>
                    <td className={`px-4 py-3 text-right font-extrabold tabular-nums ${r.balance > 0 ? "text-warn" : "text-good"}`}>
                      {formatINR(r.balance)}
                    </td>
                    {(!readOnly || rows.some((x) => x.phone)) && (
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-2">
                          {r.phone && <CallButton phone={r.phone} name={r.headName} />}
                          {!readOnly && (
                            <Link href={`${basePath}/households/${r.id}#record-payment`} className={btn("primary", "sm")}>
                              <Icon name="plus" />Record
                            </Link>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pager pathname={listPath} params={keep} page={w.page} pages={w.pages} total={w.total} from={w.from} to={w.to} />
        </>
      )}
    </div>
  );
}
