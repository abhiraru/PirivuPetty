import { formatINR } from "@/lib/money";

/** Progress bar always paired with exact rupee text for clarity. */
export function ProgressBar({ paid, pledged, label = "Collection progress" }: { paid: number; pledged: number | null; label?: string }) {
  if (pledged === null || pledged <= 0) {
    return (
      <div className="space-y-1">
        <div className="flex items-center justify-between text-xs text-muted">
          <span>{paid > 0 ? `Paid ${formatINR(paid)} (no promise)` : "No promise yet"}</span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-gray-100">
          <div className="h-full rounded-full bg-good" style={{ width: paid > 0 ? "100%" : "0%" }} />
        </div>
      </div>
    );
  }
  const pct = Math.min(100, Math.round((paid / pledged) * 100));
  const full = paid >= pledged;
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="text-muted tabular-nums">
          <b className="font-semibold text-fg">{formatINR(paid)}</b> of {formatINR(pledged)}
        </span>
        <span className={`font-bold tabular-nums ${full ? "text-good" : "text-muted"}`}>{pct}%</span>
      </div>
      <div
        className="h-1.5 overflow-hidden rounded-full bg-gray-100"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label}
      >
        <div className={`h-full rounded-full ${full ? "bg-good" : "bg-accent"}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
