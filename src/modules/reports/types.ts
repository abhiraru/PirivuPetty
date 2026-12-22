export type Cell = string | number | null;
export type Col = { key: string; label: string; kind?: "money" | "int" | "text"; filter?: boolean; /** The money column the less / equal / greater amount filter reads. */ amountFilter?: boolean };
/** `dateKey` names a hidden ISO-date field on each row that the date-range filter reads. */
export type Table = { title: string; /** Short label for the view switch; defaults to the title. */ tab?: string; note?: string; cols: Col[]; rows: Record<string, Cell>[]; totalRow?: Record<string, Cell>; dateKey?: string };
export type Kpi = { label: string; value: number | string; money?: boolean; hint?: string };
/** `kpis` are the headline figures shown above the views. A report with several tables shows one at a time. */
export type Report = { id: string; title: string; festivalName: string; tables: Table[]; kpis?: Kpi[] };

/** The view-switch address for a table: `?view=payments`. */
export const viewSlug = (t: Table) => (t.tab ?? t.title).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Adds a totals row summing every money/int column. The first column carries the "Total" label. */
export function withTotals(t: Table): Table {
  if (t.rows.length === 0) return t;
  const totalRow: Record<string, Cell> = { [t.cols[0].key]: "Total" };
  for (const c of t.cols.slice(1)) {
    if (c.kind === "money" || c.kind === "int") totalRow[c.key] = t.rows.reduce((s, r) => s + (typeof r[c.key] === "number" ? (r[c.key] as number) : 0), 0);
  }
  return { ...t, totalRow };
}
