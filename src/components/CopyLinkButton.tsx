"use client";

import { useState } from "react";
import { Icon } from "./ui/Icon";

/** Copies the receipt's private link. Falls back for phones opened over plain http, where the clipboard API is blocked. */
export function CopyLinkButton({ path, className }: { path: string; className?: string }) {
  const [state, setState] = useState<"idle" | "copied" | "manual">("idle");
  const [url, setUrl] = useState("");

  async function copy() {
    const full = `${window.location.origin}${path}`;
    setUrl(full);
    try {
      await navigator.clipboard.writeText(full);
      setState("copied");
    } catch {
      const t = document.createElement("textarea");
      t.value = full;
      t.setAttribute("readonly", "");
      t.style.position = "fixed";
      t.style.opacity = "0";
      document.body.appendChild(t);
      t.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(t);
      setState(ok ? "copied" : "manual");
    }
    if (state !== "manual") setTimeout(() => setState((s) => (s === "copied" ? "idle" : s)), 2500);
  }

  return (
    <>
      <button type="button" onClick={copy} className={className}>
        <Icon name={state === "copied" ? "check" : "copy"} />
        {state === "copied" ? "Link copied" : "Copy link"}
      </button>
      {state === "manual" && (
        <input readOnly value={url} onFocus={(e) => e.currentTarget.select()} aria-label="Receipt link, press and hold to copy" className="mt-2 w-full rounded-xl border bg-card px-3 py-2 text-xs" />
      )}
    </>
  );
}
