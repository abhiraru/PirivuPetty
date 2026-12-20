"use client";

import { useState } from "react";
import { Icon } from "./ui/Icon";

/**
 * Sends the receipt on WhatsApp. On a phone that can share files, the PDF itself goes to the share sheet (pick WhatsApp
 * and the contact). Otherwise it opens WhatsApp to the household's number with the private link in the message.
 */
export function WhatsAppButton({ receiptId, token, number, phone, name, className }: { receiptId: string; token: string; number: string; phone: string | null; name: string; className?: string }) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  async function send() {
    setBusy(true);
    setNote("");
    const link = `${window.location.origin}/r/${token}`;
    const message = `Dear ${name}, thank you for your contribution. Your receipt ${number}: ${link}`;
    try {
      const res = await fetch(`/api/receipts/${receiptId}/pdf`);
      if (res.ok) {
        const file = new File([await res.blob()], `Receipt-${number}.pdf`, { type: "application/pdf" });
        if (navigator.canShare?.({ files: [file] })) {
          await navigator.share({ files: [file], text: message });
          return;
        }
      }
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return; // the person closed the share sheet
    } finally {
      setBusy(false);
    }
    const digits = (phone ?? "").replace(/\D/g, "");
    const to = digits.length === 10 ? `91${digits}` : digits;
    window.open(`https://wa.me/${to}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
    setNote(phone ? "" : "No phone number saved for this household: choose the contact in WhatsApp.");
  }

  return (
    <>
      <button type="button" onClick={send} disabled={busy} className={className}>
        <Icon name="arrow" />
        {busy ? "Preparing..." : "Send on WhatsApp"}
      </button>
      {note && <p className="w-full text-xs text-muted">{note}</p>}
    </>
  );
}
