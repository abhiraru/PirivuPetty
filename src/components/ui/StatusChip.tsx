import { Icon } from "./Icon";
import { statusTone, type StatusTone } from "./statusTone";

const STYLE: Record<StatusTone, string> = {
  good: "bg-good-bg text-good",
  warn: "bg-warn-bg text-warn",
  bad: "bg-bad-bg text-bad",
  info: "bg-info-bg text-info",
  neutral: "bg-gray-100 text-muted",
};

/** Accessible status badge combining icon + word + semantic tint so status never relies on colour alone. */
export function StatusChip({ status, label, toneOverride }: { status: string; label?: string; toneOverride?: StatusTone }) {
  const mapped = statusTone(status);
  const tone = toneOverride ?? mapped.tone;
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold ${STYLE[tone]}`}>
      <Icon name={mapped.icon} className="h-3.5 w-3.5 shrink-0 fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:2.2]" />
      <span>{label ?? mapped.label}</span>
    </span>
  );
}
