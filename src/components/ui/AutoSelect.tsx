"use client";

export function AutoSelect({
  name,
  defaultValue,
  ariaLabel,
  className = "field mt-1",
  children,
}: {
  name: string;
  defaultValue: string;
  ariaLabel?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <select
      name={name}
      defaultValue={defaultValue}
      aria-label={ariaLabel}
      onChange={(e) => e.currentTarget.form?.requestSubmit()}
      className={className}
    >
      {children}
    </select>
  );
}
