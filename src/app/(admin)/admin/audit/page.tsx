import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { Pager } from "@/components/Pager";
import { Segmented } from "@/components/ui/Segmented";
import { btn } from "@/components/ui/btn";
import { requireRole } from "@/lib/auth";
import { PAGE_SIZES, parsePage, parseSize } from "@/lib/pagination";
import { auditFilterOptions, searchAudit } from "@/modules/audit/queries";

type SP = Record<string, string | undefined>;

export default async function AuditPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireRole("ADMIN");
  const sp = await searchParams;
  const size = parseSize(sp.size);
  const filters = { q: sp.q, user: sp.user, action: sp.action, entity: sp.entity, from: sp.from, to: sp.to };
  const [{ rows, window: w }, opts] = await Promise.all([searchAudit(filters, parsePage(sp.page), size), auditFilterOptions()]);
  const active = Object.values(filters).some(Boolean);
  const keep: SP = {};
  for (const [k, v] of Object.entries(sp)) if (v && k !== "page") keep[k] = v;

  return (
    <div className="space-y-4">
      <PageHeader title="Audit log" subtitle="Every change to money, people and records, newest first." />

      <form className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Audit log filters">
        <label className="text-xs font-semibold text-muted">
          Search
          <input name="q" defaultValue={sp.q} placeholder="Action, record or person" className="field mt-1" />
        </label>
        <label className="text-xs font-semibold text-muted">
          Person
          <select name="user" defaultValue={sp.user ?? ""} className="field mt-1">
            <option value="">Everyone</option>
            <option value="none">System / not signed in</option>
            {opts.people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </label>
        <label className="text-xs font-semibold text-muted">
          Action
          <select name="action" defaultValue={sp.action ?? ""} className="field mt-1">
            <option value="">All actions</option>
            {opts.actions.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        </label>
        <label className="text-xs font-semibold text-muted">
          Record type
          <select name="entity" defaultValue={sp.entity ?? ""} className="field mt-1">
            <option value="">All types</option>
            {opts.entities.map((e) => <option key={e} value={e}>{e}</option>)}
          </select>
        </label>
        <label className="text-xs font-semibold text-muted">
          From date
          <input type="date" name="from" defaultValue={sp.from} className="field mt-1" />
        </label>
        <label className="text-xs font-semibold text-muted">
          To date
          <input type="date" name="to" defaultValue={sp.to} className="field mt-1" />
        </label>
        <div className="text-xs font-semibold text-muted">
          Rows per page
          <div className="mt-1">
            <Segmented name="size" label="Rows per page" value={String(size)} options={PAGE_SIZES.map((n) => ({ value: String(n), label: String(n) }))} />
          </div>
        </div>
        <div className="flex items-end gap-2">
          <button className="btn btn-primary">Apply</button>
          {active && <Link href="/admin/audit" className={btn("secondary", "sm")}>Reset</Link>}
        </div>
      </form>

      {rows.length === 0 ? (
        <div className="card p-6 text-center text-sm text-muted">
          {active ? "Nothing matches these filters." : "No activity recorded yet."}
        </div>
      ) : (
        <>
          {/* Mobile Cards */}
          <ul className="space-y-3 md:hidden">
            {rows.map((l) => (
              <li key={l.id} className="card space-y-1.5 p-4 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-subtle-2 px-2.5 py-0.5 font-bold text-fg">{l.action}</span>
                  <span className="text-muted tabular-nums">{l.createdAt.toLocaleString("en-IN")}</span>
                </div>
                <p className="font-semibold">{l.user?.name ?? "system"} · {l.entity}</p>
                {(l.after || l.entityId) && (
                  <p className="break-words rounded-lg bg-subtle p-2 font-mono text-[11px] text-muted">
                    {l.after ? JSON.stringify(l.after) : l.entityId}
                  </p>
                )}
              </li>
            ))}
          </ul>

          {/* Laptop Table */}
          <div className="card hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-subtle text-xs font-bold uppercase tracking-wider text-muted">
                <tr>
                  <th className="px-4 py-3">When</th>
                  <th className="px-4 py-3">Who</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Record</th>
                  <th className="px-4 py-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {rows.map((l) => (
                  <tr key={l.id} className="align-top hover:bg-subtle/60">
                    <td className="whitespace-nowrap px-4 py-3 text-xs tabular-nums text-muted">{l.createdAt.toLocaleString("en-IN")}</td>
                    <td className="px-4 py-3 font-semibold">{l.user?.name ?? "system"}</td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-subtle-2 px-2.5 py-0.5 text-xs font-bold">{l.action}</span>
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-muted">{l.entity}</td>
                    <td className="max-w-xs break-words px-4 py-3 font-mono text-xs text-muted">{l.after ? JSON.stringify(l.after) : l.entityId ?? ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager pathname="/admin/audit" params={keep} page={w.page} pages={w.pages} total={w.total} from={w.from} to={w.to} />
        </>
      )}
    </div>
  );
}
