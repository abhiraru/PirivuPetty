"use client";

import { useActionState, useState } from "react";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Icon } from "@/components/ui/Icon";
import { loginAction } from "./actions";

export default function LoginPage() {
  const [error, action, pending] = useActionState(loginAction, undefined);
  const [showPw, setShowPw] = useState(false);

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[1fr_1.1fr]">
      {/* Left Brand Panel (Laptop) */}
      <aside className="hidden flex-col justify-between bg-hero p-10 text-hero-fg lg:flex">
        <div className="flex items-center gap-3">
          <Logo size={42} />
          <div>
            <p className="text-lg font-extrabold leading-tight tracking-[0.1em]">PIRIVUPETTY</p>
            <p className="text-xs opacity-75">Festival Collection &amp; Treasury Ledger</p>
          </div>
        </div>

        <div className="max-w-md space-y-4">
          <span className="inline-flex items-center gap-2 rounded-full bg-[var(--hero-soft)] px-3 py-1 text-xs font-bold text-accent">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
            Committee Operations Portal
          </span>
          <h2 className="text-3xl font-extrabold leading-tight tracking-tight">
            Every rupee pledged, collected, and spent — fully traceable.
          </h2>
          <p className="text-sm leading-relaxed opacity-80">
            Designed with clear separation of duties for field collectors, treasurers managing cash and bank balances, and committee administrators.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 border-t border-[var(--hero-soft)] pt-5 text-xs">
          <div>
            <p className="font-bold">Collectors</p>
            <p className="mt-0.5 opacity-70">Mobile-first household queue &amp; instant receipts</p>
          </div>
          <div>
            <p className="font-bold">Treasurer</p>
            <p className="mt-0.5 opacity-70">Handover approvals, cheques &amp; bill vault</p>
          </div>
          <div>
            <p className="font-bold">Admin</p>
            <p className="mt-0.5 opacity-70">Festivals, Excel import, audit &amp; reports</p>
          </div>
        </div>
      </aside>

      {/* Right Sign-in Form */}
      <main className="flex min-h-screen flex-col justify-center p-6 sm:p-10">
        <div className="mx-auto w-full max-w-sm space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 lg:invisible">
              <Logo size={40} />
              <div>
                <p className="text-base font-extrabold leading-tight tracking-[0.1em]">PIRIVUPETTY</p>
                <p className="text-xs text-muted">The festival collection box</p>
              </div>
            </div>
            <ThemeToggle />
          </div>

          <div className="card p-6 sm:p-7">
            <h1 className="text-xl font-extrabold tracking-tight">Sign in</h1>
            <p className="mb-5 mt-1 text-sm text-muted">Use the username and password given by your admin.</p>

            <form action={action} className="flex flex-col gap-4">
              <label className="text-xs font-bold uppercase tracking-wider text-muted">
                Username
                <input
                  name="username"
                  autoComplete="username"
                  required
                  placeholder="Enter your username"
                  className="field mt-1.5"
                />
              </label>

              <label className="text-xs font-bold uppercase tracking-wider text-muted">
                Password
                <div className="relative mt-1.5">
                  <input
                    name="password"
                    type={showPw ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    placeholder="Enter your password"
                    className="field pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    aria-label={showPw ? "Hide password" : "Show password"}
                    className="absolute right-1.5 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-muted hover:bg-subtle-2 hover:text-fg"
                  >
                    <Icon name={showPw ? "eyeOff" : "eye"} className="h-4 w-4 fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:1.8]" />
                  </button>
                </div>
              </label>

              {error && (
                <p role="alert" className="rounded-xl bg-bad-bg px-3.5 py-2.5 text-sm font-medium text-bad">
                  {error}
                </p>
              )}

              <button disabled={pending} className="btn btn-primary btn-lg mt-1 w-full">
                {pending ? <><span className="btn-spinner" />Signing in...</> : "Sign in"}
              </button>
            </form>
          </div>

          <p className="text-center text-xs text-muted">
            Forgot your password? Ask your committee admin to reset it under Users.
          </p>
        </div>
      </main>
    </div>
  );
}
