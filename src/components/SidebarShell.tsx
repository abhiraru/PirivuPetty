"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useId, useRef } from "react";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";
import { Avatar } from "./ui/Avatar";
import { Icon, type IconName } from "./ui/Icon";
import { btn } from "./ui/btn";

export type NavItem = {
  href: string;
  label: string;
  icon?: IconName;
  exact?: boolean;
  badge?: string | number;
};

export type NavGroup = {
  title: string;
  items: NavItem[];
};

function isActive(path: string, item: NavItem) {
  return item.exact ? path === item.href : path === item.href || path.startsWith(`${item.href}/`);
}

function SidebarContent({
  title,
  userName,
  groups,
  signOutSlot,
  onNavigate,
}: {
  title: string;
  userName: string;
  groups: NavGroup[];
  signOutSlot: React.ReactNode;
  onNavigate?: () => void;
}) {
  const path = usePathname();
  return (
    <div className="flex h-full flex-col justify-between bg-hero p-4 text-hero-fg">
      <div className="space-y-5 overflow-y-auto">
        <Link href="/" onClick={onNavigate} className="flex items-center gap-2.5 border-b border-[var(--hero-soft)] px-1 pb-4">
          <Logo size={32} />
          <div className="min-w-0">
            <p className="text-sm font-extrabold leading-tight tracking-[0.09em]">PIRIVUPETTY</p>
            <p className="text-[11px] opacity-75">{title} Workspace</p>
          </div>
        </Link>

        <nav aria-label="Sidebar navigation" className="space-y-5">
          {groups.map((g) => (
            <div key={g.title}>
              <p className="mb-1.5 px-3 text-[11px] font-bold uppercase tracking-wider text-hero-fg/60">{g.title}</p>
              <ul className="space-y-0.5">
                {g.items.map((item) => {
                  const on = isActive(path, item);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={onNavigate}
                        aria-current={on ? "page" : undefined}
                        className={`flex min-h-[40px] items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm font-semibold transition ${
                          on
                            ? "bg-accent text-accent-fg shadow-sm"
                            : "text-hero-fg/85 hover:bg-[var(--hero-soft)] hover:text-hero-fg"
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          {item.icon && (
                            <Icon
                              name={item.icon}
                              className="h-4 w-4 shrink-0 fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:1.9]"
                            />
                          )}
                          <span className="truncate">{item.label}</span>
                        </span>
                        {item.badge !== undefined && item.badge !== 0 && item.badge !== "0" && (
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                              on ? "bg-black/15 text-accent-fg" : "bg-[var(--hero-soft)] text-hero-fg"
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <div className="mt-4 space-y-2 border-t border-[var(--hero-soft)] pt-3">
        <Link
          href="/account"
          onClick={onNavigate}
          className="flex items-center gap-2.5 rounded-xl bg-[var(--hero-soft)] p-2.5 transition hover:bg-white/15"
        >
          <Avatar name={userName} tone="accent" size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-bold text-hero-fg">{userName}</p>
            <p className="truncate text-[11px] text-hero-fg/70">Account &amp; password</p>
          </div>
        </Link>
        {signOutSlot}
      </div>
    </div>
  );
}

export function SidebarShell({
  title,
  userName,
  groups,
  festival,
  hasBottomTabs,
  signOutSlot,
  drawerSignOutSlot,
  children,
}: {
  title: string;
  userName: string;
  groups: NavGroup[];
  festival?: { name: string; status: string } | null;
  hasBottomTabs?: boolean;
  signOutSlot: React.ReactNode;
  drawerSignOutSlot: React.ReactNode;
  children: React.ReactNode;
}) {
  const drawerRef = useRef<HTMLDialogElement>(null);
  const drawerId = useId();
  const pressedOutside = useRef(false);

  const openDrawer = () => drawerRef.current?.showModal();
  const closeDrawer = () => drawerRef.current?.close();

  const statusLabel =
    festival?.status === "ACTIVE" ? "Active" : festival?.status === "CLOSED" ? "Closed" : festival?.status === "DRAFT" ? "Draft" : "";
  const statusPillClass =
    festival?.status === "ACTIVE"
      ? "bg-good-bg text-good"
      : festival?.status === "DRAFT"
        ? "bg-info-bg text-info"
        : "bg-gray-100 text-muted";

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      {/* Desktop / Laptop Permanent Sidebar */}
      <aside className="hidden lg:sticky lg:top-0 lg:block lg:h-screen lg:overflow-y-auto print:hidden">
        <SidebarContent title={title} userName={userName} groups={groups} signOutSlot={signOutSlot} />
      </aside>

      {/* Mobile / Tablet Modal Navigation Drawer */}
      <dialog
        id={drawerId}
        ref={drawerRef}
        aria-label={`${title} navigation menu`}
        onPointerDown={(e) => {
          const r = drawerRef.current?.getBoundingClientRect();
          if (r) pressedOutside.current = e.clientX > r.right;
        }}
        onPointerUp={(e) => {
          const r = drawerRef.current?.getBoundingClientRect();
          if (r && pressedOutside.current && e.clientX > r.right) closeDrawer();
          pressedOutside.current = false;
        }}
        className="m-0 h-full max-h-none w-[min(280px,84vw)] max-w-none border-0 bg-hero p-0 text-hero-fg shadow-2xl lg:hidden"
      >
        <div className="relative h-full">
          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close navigation menu"
            className="absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-xl bg-[var(--hero-soft)] text-hero-fg hover:bg-white/20"
            autoFocus
          >
            <Icon name="x" className="h-4 w-4 fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:2]" />
          </button>
          <SidebarContent title={title} userName={userName} groups={groups} signOutSlot={drawerSignOutSlot} onNavigate={closeDrawer} />
        </div>
      </dialog>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-20 border-b bg-card/95 backdrop-blur print:hidden">
          <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 lg:px-6">
            <div className="flex min-w-0 items-center gap-2.5">
              {/* Mobile/Tablet Menu Trigger (hidden for collector phones if bottom tabs cover it, or kept on md+ / non-tab roles) */}
              <button
                type="button"
                onClick={openDrawer}
                aria-label="Open navigation menu"
                aria-controls={drawerId}
                className={`${hasBottomTabs ? "hidden md:inline-flex" : "inline-flex"} ${btn("secondary", "sm", "btn-icon lg:hidden")}`}
              >
                <Icon name="menu" />
              </button>

              <Link href="/" className="flex items-center gap-2 font-extrabold lg:hidden">
                <Logo size={26} />
                <span className="text-sm tracking-[0.08em]">PIRIVUPETTY</span>
              </Link>

              {festival ? (
                <div className={`hidden whitespace-nowrap items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold sm:inline-flex ${statusPillClass}`}>
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" aria-hidden="true" />
                  <span>{festival.name}</span>
                  {statusLabel && <span className="opacity-80">· {statusLabel}</span>}
                </div>
              ) : (
                <span className="hidden whitespace-nowrap rounded-full bg-gray-100 px-2.5 py-1 text-xs font-semibold text-muted sm:inline-flex">
                  No active festival
                </span>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-2.5">
              <ThemeToggle />
              <Link
                href="/account"
                className="flex items-center gap-2 rounded-full border border-transparent py-1 pl-1 pr-1 hover:bg-gray-100 lg:hidden"
                title="My account"
                aria-label="My account"
              >
                <Avatar name={userName} tone="accent" size="sm" />
                <span className="hidden text-xs font-semibold md:inline">{userName}</span>
              </Link>
              <span className="hidden items-center gap-2 text-xs font-semibold text-muted lg:inline-flex">
                <span className="rounded-full bg-gray-100 px-2.5 py-1 text-fg">{title}</span>
              </span>
            </div>
          </div>

          {festival && (
            <div className="flex items-center justify-between border-t bg-subtle px-4 py-1.5 text-xs sm:hidden">
              <span className="flex min-w-0 items-center gap-1.5 font-bold text-fg">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-good" aria-hidden="true" />
                <span className="truncate">{festival.name}</span>
              </span>
              {statusLabel && (
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${statusPillClass}`}>
                  {statusLabel}
                </span>
              )}
            </div>
          )}
        </header>

        <main className={`mx-auto w-full max-w-7xl flex-1 px-4 py-5 lg:px-6 lg:py-6 ${hasBottomTabs ? "pb-28 md:pb-8" : "pb-8"}`}>
          {children}
        </main>
      </div>
    </div>
  );
}
