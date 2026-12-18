"use client";

/**
 * A switch for 2 to 4 short choices. Radio buttons underneath, so it works in a plain GET form
 * and optionally auto-submits the form when changed.
 */
export function Segmented({
  name,
  label,
  options,
  value,
  autoSubmit = true,
}: {
  name: string;
  label: string;
  options: { value: string; label: string }[];
  value: string;
  autoSubmit?: boolean;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="seg">
      {options.map((o) => (
        <label key={o.value}>
          <input
            type="radio"
            name={name}
            value={o.value}
            defaultChecked={o.value === value}
            onChange={autoSubmit ? (e) => e.currentTarget.form?.requestSubmit() : undefined}
          />
          {o.label}
        </label>
      ))}
    </div>
  );
}
