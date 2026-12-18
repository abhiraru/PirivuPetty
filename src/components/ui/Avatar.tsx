const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "?";

export function Avatar({ name, tone = "subtle", size = "md" }: { name: string; tone?: "accent" | "subtle"; size?: "sm" | "md" }) {
  const dims = size === "sm" ? "h-8 w-8 text-xs" : "h-10 w-10 text-sm";
  const color = tone === "accent" ? "bg-accent text-accent-fg" : "bg-gray-100 text-muted";
  return (
    <span className={`grid flex-none place-items-center rounded-full font-bold ${dims} ${color}`} aria-hidden="true">
      {initials(name)}
    </span>
  );
}
