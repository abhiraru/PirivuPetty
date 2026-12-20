"use client";

import { Icon } from "./ui/Icon";

/** WhatsApp number from a saved phone: 10 digits get +91; anything else is used as typed (digits only). */
export function whatsappNumber(phone: string | null): string {
  const digits = (phone ?? "").replace(/\D/g, "");
  return digits.length === 10 ? `91${digits}` : digits.replace(/^0+/, "");
}

/**
 * Opens the household's own WhatsApp chat (even if the number is not saved in the collector's phone) with the thank-you
 * message and the private receipt link already typed. The collector only presses send. Without a phone number it points to Edit details.
 */
export function WhatsAppButton({ token, number, amount, phone, name, className }: { token: string; number: string; amount: string; phone: string | null; name: string; className?: string }) {
  const to = whatsappNumber(phone);

  if (!to) {
    return (
      <button type="button" className={className} onClick={() => window.dispatchEvent(new CustomEvent("sheet:edit-household"))}>
        <Icon name="phone" />Add phone to send on WhatsApp
      </button>
    );
  }
  const message = (origin: string) => `Dear ${name}, thank you for your contribution of ${amount}. Your receipt ${number}: ${origin}/r/${token}`;
  return (
    <button
      type="button"
      className={className}
      onClick={() => window.open(`https://wa.me/${to}?text=${encodeURIComponent(message(window.location.origin))}`, "_blank", "noopener,noreferrer")}
    >
      <Icon name="arrow" />Send on WhatsApp
    </button>
  );
}
