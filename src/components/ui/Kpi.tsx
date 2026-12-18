/** One headline number. Pass `action` for a button under it (for example "Hand over"). */
export function Kpi({
  label,
  value,
  hint,
  tone,
  action,
  className = "",
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "warn" | "bad";
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`card flex min-w-0 flex-col gap-0.5 p-4 ${className}`}>
      <p className="text-xs font-semibold text-muted">{label}</p>
      <p className={`mt-0.5 text-2xl font-extrabold tabular-nums tracking-tight ${tone === "warn" ? "text-warn" : tone === "bad" ? "text-bad" : ""}`}>
        {value}
      </p>
      {hint && <p className="text-xs text-muted">{hint}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
