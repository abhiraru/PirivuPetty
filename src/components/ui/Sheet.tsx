"use client";

import { createContext, useContext, useEffect, useId, useRef } from "react";
import { Icon, type IconName } from "./Icon";
import { btn, type BtnSize, type BtnVariant } from "./btn";

const SheetCloseCtx = createContext<(() => void) | null>(null);

/** Returns a close callback when rendered inside a <Sheet>, or null otherwise. */
export function useSheetClose() {
  return useContext(SheetCloseCtx);
}

/** Button that opens a matching <Sheet eventId="..."> from anywhere on the page (e.g. a mobile sticky bar). */
export function SheetTrigger({
  eventId,
  label,
  icon = "plus",
  variant = "primary",
  size = "md",
  className = "",
}: {
  eventId: string;
  label: string;
  icon?: IconName;
  variant?: BtnVariant;
  size?: BtnSize;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new CustomEvent(`sheet:${eventId}`))}
      className={btn(variant, size, className)}
    >
      {icon && <Icon name={icon} />}
      <span>{label}</span>
    </button>
  );
}

/**
 * Accessible top-layer overlay built on native <dialog>.
 * - Mobile (<640px): slides up as a bottom sheet with a drag-cue pill.
 * - Laptop (>=640px): centered dialog ("sheet") or right-aligned slide-over panel ("drawer").
 */
export function Sheet({
  triggerLabel,
  triggerIcon,
  triggerVariant = "primary",
  triggerSize = "md",
  triggerClassName = "",
  title,
  subtitle,
  mode = "sheet",
  openOnHash,
  eventId,
  children,
}: {
  triggerLabel: string;
  triggerIcon?: IconName;
  triggerVariant?: BtnVariant;
  triggerSize?: BtnSize;
  triggerClassName?: string;
  title: string;
  subtitle?: string;
  mode?: "sheet" | "drawer";
  openOnHash?: string;
  eventId?: string;
  children: React.ReactNode;
}) {
  const dlgRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const pressedOutside = useRef(false);

  const open = () => {
    if (dlgRef.current && !dlgRef.current.open) dlgRef.current.showModal();
  };
  const close = () => dlgRef.current?.close();

  useEffect(() => {
    const cleanups: (() => void)[] = [];
    if (openOnHash) {
      const checkHash = () => {
        if (window.location.hash === openOnHash) open();
      };
      checkHash();
      window.addEventListener("hashchange", checkHash);
      cleanups.push(() => window.removeEventListener("hashchange", checkHash));
    }
    if (eventId) {
      const handler = () => open();
      window.addEventListener(`sheet:${eventId}`, handler);
      cleanups.push(() => window.removeEventListener(`sheet:${eventId}`, handler));
    }
    return () => cleanups.forEach((fn) => fn());
  }, [openOnHash, eventId]);

  function onPointerDown(e: React.PointerEvent<HTMLDialogElement>) {
    const dlg = dlgRef.current;
    if (!dlg) return;
    const r = dlg.getBoundingClientRect();
    pressedOutside.current = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  }

  function onPointerUp(e: React.PointerEvent<HTMLDialogElement>) {
    const dlg = dlgRef.current;
    if (!dlg || !pressedOutside.current) return;
    const r = dlg.getBoundingClientRect();
    const stillOutside = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    if (stillOutside) close();
    pressedOutside.current = false;
  }

  const posClass =
    mode === "drawer"
      ? "m-auto mb-0 w-full max-w-lg rounded-t-3xl sm:my-0 sm:mr-0 sm:ml-auto sm:h-full sm:max-h-none sm:max-w-md sm:rounded-none sm:rounded-l-[22px]"
      : "m-auto mb-0 w-full max-w-lg rounded-t-3xl sm:mb-auto sm:rounded-[22px]";

  return (
    <>
      <button type="button" onClick={open} className={btn(triggerVariant, triggerSize, triggerClassName)}>
        {triggerIcon && <Icon name={triggerIcon} />}
        <span>{triggerLabel}</span>
      </button>

      <dialog
        ref={dlgRef}
        aria-labelledby={titleId}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        className={`${posClass} max-h-[92dvh] overflow-y-auto border bg-card p-0 text-fg shadow-2xl`}
      >
        <div className="p-5 sm:p-6">
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line sm:hidden" aria-hidden="true" />
          <div className="flex items-start justify-between gap-3 border-b pb-4">
            <div className="min-w-0">
              <h1 id={titleId} className="text-lg font-extrabold tracking-tight text-fg">
                {title}
              </h1>
              {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
            </div>
            <button
              type="button"
              onClick={close}
              aria-label={`Close ${title}`}
              className={btn("secondary", "sm", "btn-icon shrink-0")}
            >
              <Icon name="x" />
            </button>
          </div>
          <div className="mt-4">
            <SheetCloseCtx.Provider value={close}>{children}</SheetCloseCtx.Provider>
          </div>
        </div>
      </dialog>
    </>
  );
}
