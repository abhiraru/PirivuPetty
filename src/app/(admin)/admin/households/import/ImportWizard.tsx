"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Icon } from "@/components/ui/Icon";
import { Kpi } from "@/components/ui/Kpi";
import { confirmImportAction, previewImportAction, type PreviewState } from "@/modules/imports/actions";

const rupees = (paise: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(paise / 100);

export function ImportWizard() {
  const [preview, previewAction, previewing] = useActionState<PreviewState, FormData>(previewImportAction, {});
  const [result, confirmAction, confirming] = useActionState<PreviewState, FormData>(confirmImportAction, {});

  const plan = preview.plan;
  const step = result.done ? 3 : plan ? 2 : 1;

  const valid = preview.results?.flatMap((r) => (r.clean ? [r.clean] : [])) ?? [];
  const bad = [
    ...(preview.results?.filter((r) => r.error).map((r) => ({ line: r.line, name: r.row.name, message: r.error!, skipped: false })) ?? []),
    ...(plan?.problems ?? []),
  ].sort((x, y) => x.line - y.line);
  const errors = bad.filter((p) => !p.skipped);
  const skipped = bad.filter((p) => p.skipped);

  const steps = [
    [1, "Upload file"],
    [2, "Validate & preview"],
    [3, "Import complete"],
  ] as const;

  return (
    <div className="space-y-5">
      {/* 3-Step Visual Stepper */}
      <ol className="grid grid-cols-3 gap-2.5" aria-label="Import steps">
        {steps.map(([n, label]) => {
          const active = step === n;
          const done = step > n;
          return (
            <li
              key={n}
              className={`rounded-2xl border p-3 text-xs transition ${
                active
                  ? "border-primary bg-primary text-primary-fg"
                  : done
                    ? "border-good/30 bg-good-bg text-good"
                    : "bg-card text-muted"
              }`}
            >
              <span className="font-extrabold uppercase tracking-wider">Step {n}</span>
              <p className="mt-0.5 font-bold">{label}</p>
            </li>
          );
        })}
      </ol>

      {result.done ? (
        <div className="card space-y-4 p-6">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-good-bg text-good">
              <Icon name="check" className="h-5 w-5 fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:2.2]" />
            </span>
            <div>
              <h2 className="text-base font-extrabold">Import finished</h2>
              <p className="text-xs text-muted">You can undo this batch from Previous imports below if needed.</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Kpi label="Households created" value={String(result.done.createdHouseholds)} />
            <Kpi label="Pledges recorded" value={String(result.done.createdPledges)} />
            <Kpi label="Payments recorded" value={String(result.done.createdPayments)} />
            <Kpi label="Skipped / issues" value={String(result.done.skipped + result.done.notImported)} />
          </div>

          <div className="flex flex-wrap gap-2">
            <Link href="/admin/households" className="btn btn-primary">View households</Link>
          </div>
        </div>
      ) : (
        <>
          {/* Step 1: Upload Dropzone */}
          <form action={previewAction} className="card space-y-3 p-5">
            <label className="block text-sm font-bold">
              Choose Excel or CSV file (.xlsx, .csv)
              <input type="file" name="file" accept=".xlsx,.csv" required className="mt-2 w-full" />
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <button disabled={previewing} className="btn btn-primary">
                {previewing ? <><span className="btn-spinner" />Checking file...</> : <><Icon name="upload" />Check &amp; preview rows</>}
              </button>
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- file download, not a page */}
              <a href="/admin/households/import/template" className="btn btn-secondary btn-sm">
                <Icon name="download" />Download template
              </a>
            </div>
            {preview.error && <p role="alert" className="rounded-xl bg-bad-bg px-3.5 py-2.5 text-sm font-medium text-bad">{preview.error}</p>}
          </form>

          {/* Step 2: Validation Summary & Problems Table */}
          {plan && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Kpi label="Ready to import" value={String(plan.readyRows)} hint={preview.fileName} />
                <Kpi label="New households" value={String(plan.newHouseholds)} hint={`${plan.existingHouseholds} matched existing`} />
                <Kpi label="Total promised" value={rupees(plan.pledgeTotal)} hint={`${plan.pledges} pledges · ${plan.paid} paid`} />
                <Kpi
                  label="Rows with problems"
                  value={String(errors.length)}
                  tone={errors.length > 0 ? "bad" : undefined}
                  hint={skipped.length > 0 ? `${skipped.length} already in app` : `${rupees(plan.paidTotal)} payments`}
                />
              </div>

              {errors.length > 0 && (
                <div className="card overflow-hidden border-bad/40">
                  <div className="border-b bg-bad-bg px-4 py-3 text-sm font-bold text-bad">
                    {errors.length} row{errors.length === 1 ? "" : "s"} will be skipped due to validation errors
                  </div>
                  <div className="max-h-64 overflow-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b bg-subtle font-bold uppercase tracking-wider text-muted">
                        <tr>
                          <th className="px-4 py-2.5">Row</th>
                          <th className="px-4 py-2.5">Household</th>
                          <th className="px-4 py-2.5">Problem</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {errors.map((r) => (
                          <tr key={r.line}>
                            <td className="px-4 py-2 font-bold tabular-nums">{r.line}</td>
                            <td className="px-4 py-2 font-semibold">{r.name || "—"}</td>
                            <td className="px-4 py-2 text-bad">{r.message}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {skipped.length > 0 && (
                <details className="card p-4 text-sm">
                  <summary className="cursor-pointer font-bold">{skipped.length} rows already in the app will be left unchanged</summary>
                  <ul className="mt-2 max-h-52 space-y-1 overflow-auto text-xs text-muted">
                    {skipped.map((r) => (
                      <li key={r.line}>Row {r.line} ({r.name}): {r.message}</li>
                    ))}
                  </ul>
                </details>
              )}

              {plan.readyRows > 0 && (
                <form action={confirmAction} className="card flex flex-wrap items-center justify-between gap-3 p-4">
                  <input type="hidden" name="rows" value={JSON.stringify(valid)} />
                  <input type="hidden" name="fileName" value={preview.fileName} />
                  <p className="text-sm text-muted">
                    Ready to import <b className="text-fg">{plan.readyRows}</b> rows ({rupees(plan.paidTotal)} payments credited to area collectors).
                  </p>
                  <button disabled={confirming} className="btn btn-primary btn-lg">
                    {confirming ? <><span className="btn-spinner" />Importing...</> : <><Icon name="check" />Import {plan.readyRows} rows</>}
                  </button>
                  {result.error && <p role="alert" className="w-full rounded-xl bg-bad-bg px-3 py-2 text-sm text-bad">{result.error}</p>}
                </form>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
