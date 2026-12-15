"use client";

import { useActionState } from "react";
import { confirmImportAction, previewImportAction, type PreviewState } from "@/modules/imports/actions";

export function ImportWizard() {
  const [preview, previewAction, previewing] = useActionState<PreviewState, FormData>(previewImportAction, {});
  const [result, confirmAction, confirming] = useActionState<PreviewState, FormData>(confirmImportAction, {});

  if (result.done) {
    const d = result.done;
    return (
      <div className="space-y-2 rounded-xl border border-green-600 p-3 bg-card">
        <p className="font-medium text-green-700">Import finished.</p>
        <ul className="list-disc pl-5 text-sm">
          <li>{d.createdHouseholds} households created</li>
          <li>{d.createdPledges} pledges recorded</li>
          <li>{d.createdPayments} payments recorded</li>
          {d.skipped > 0 && <li>{d.skipped} left as they were (already had a pledge or payment)</li>}
          {d.notImported > 0 && <li>{d.notImported} rows could not be imported</li>}
        </ul>
        <p className="text-sm">You can undo this import from the list below.</p>
      </div>
    );
  }

  const valid = preview.results?.flatMap((r) => (r.clean ? [r.clean] : [])) ?? [];
  const plan = preview.plan;
  const bad = [
    ...(preview.results?.filter((r) => r.error).map((r) => ({ line: r.line, name: r.row.name, message: r.error!, skipped: false })) ?? []),
    ...(plan?.problems ?? []),
  ].sort((x, y) => x.line - y.line);
  const errors = bad.filter((p) => !p.skipped);
  const skipped = bad.filter((p) => p.skipped);
  const rupees = (paise: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(paise / 100);

  return (
    <div className="space-y-4">
      <form action={previewAction} className="grid gap-2 rounded-xl border p-3 sm:grid-cols-2 bg-card">
        <input type="file" name="file" accept=".xlsx,.csv" required className="sm:col-span-2" />
        <button disabled={previewing} className="btn btn-primary sm:col-span-2 sm:w-fit">
          {previewing ? "Checking..." : "Check file"}
        </button>
      </form>
      {preview.error && <p className="text-sm text-red-600">{preview.error}</p>}

      {plan && (
        <div className="space-y-3">
          <div className="rounded-xl border p-3 text-sm bg-card">
            <p className="mb-1 font-medium">{preview.fileName}: {plan.readyRows} rows ready, {errors.length} with problems{skipped.length > 0 ? `, ${skipped.length} already there` : ""}</p>
            <ul className="list-disc pl-5">
              <li>{plan.newHouseholds} new households, {plan.existingHouseholds} already exist (matched by name + address)</li>
              <li>{plan.pledges} pledges, {rupees(plan.pledgeTotal)} promised in total</li>
              <li>{plan.promised} only promised, {plan.partial} partly paid, {plan.paid} fully paid</li>
              <li>{plan.payments} payments to record, {rupees(plan.paidTotal)} received (collected by each area&apos;s collector, dated today)</li>
            </ul>
          </div>

          {errors.length > 0 && (
            <div className="rounded-xl border border-red-300 p-3 text-sm bg-card">
              <p className="mb-1 font-medium text-red-700">These rows will not be imported. Fix them in the file and upload again, or continue without them.</p>
              <ul className="max-h-60 overflow-auto">
                {errors.map((r) => (
                  <li key={r.line}>Row {r.line} ({r.name || "no name"}): {r.message}</li>
                ))}
              </ul>
            </div>
          )}
          {skipped.length > 0 && (
            <details className="rounded-xl border p-3 text-sm bg-card">
              <summary className="cursor-pointer font-medium">{skipped.length} rows already in the app are left as they are</summary>
              <ul className="mt-1 max-h-60 overflow-auto">
                {skipped.map((r) => (
                  <li key={r.line}>Row {r.line} ({r.name}): {r.message}</li>
                ))}
              </ul>
            </details>
          )}

          {plan.readyRows > 0 && (
            <form action={confirmAction}>
              <input type="hidden" name="rows" value={JSON.stringify(valid)} />
              <input type="hidden" name="fileName" value={preview.fileName} />
              <button disabled={confirming} className="btn btn-primary">
                {confirming ? "Importing..." : `Import ${plan.readyRows} rows`}
              </button>
              {result.error && <p className="mt-2 text-sm text-red-600">{result.error}</p>}
            </form>
          )}
        </div>
      )}
    </div>
  );
}
