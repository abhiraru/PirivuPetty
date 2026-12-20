# Architecture: receipts

## Data (one new table, one migration)
`Receipt`: `id`, `festivalId`, `householdId`, `number` (per-festival running number, for example `PP-2026-27-0001`, unique per festival), `amount` (paise, total paid), `token` (random, unguessable, unique), `snapshot` (JSON: household name, address, area, payments list with dates and methods, pledge, committee and festival names, so the receipt never changes if records are edited later), `issuedAt`, `issuedById`, `status` (ISSUED or CANCELLED), `cancelReason`.
Unique on (`festivalId`, `householdId`) for an ISSUED receipt. The existing unused `Collection.receiptNo` stays as it is.

## When a receipt is created
Inside the same transaction as recording a payment (`recordCollection`): after the insert, compute paid versus pledge; if now fully paid and no ISSUED receipt exists, create one. When a payment is voided or the pledge is raised so the household is no longer fully paid, cancel the ISSUED receipt (reason recorded, audit logged). Paying again re-issues with a new number. Pure rule in a tested function `isFullyPaid(pledge, validPaid)`.
Receipt numbers come from a per-festival counter updated in the transaction (no gaps, no duplicates).

## Rendering (free, no new storage)
- **Page** `/r/[token]` (public, outside the role layouts; the app has no global login gate, only per-layout checks, so this works as it is). A mobile-first receipt, with a Download button. Shows "This receipt is no longer available" when the token is unknown, the receipt is cancelled, or the festival is CLOSED. `noindex`, no caching, rate limited per IP.
- **PDF** `/r/[token]/pdf` renders the snapshot to PDF on request. Library: `@react-pdf/renderer` (or `pdf-lib`). Fonts are embedded; if Malayalam is needed, a Malayalam font is added. Cost is CPU only, inside Vercel's free limits for a few hundred receipts.
- **Staff PDF** `/api/receipts/[id]/pdf` for admin and treasurer reprints after the festival closes; checks role.

## WhatsApp, Stage 1 (client side)
A client button on the household page and in the Collector's list: fetches the PDF, then `navigator.share({ files: [pdf], text })` where `navigator.canShare` allows it (Android Chrome and iOS Safari). Otherwise falls back to `https://wa.me/<number>?text=<message with the private link>` (number from the household's phone with country code 91 if present, else the link opens the contact picker). No server cost, no approval, nothing to configure.

## WhatsApp, Stage 2 (only if wanted)
- Meta Business account, WhatsApp Business Account on the Cloud API, a dedicated phone number that is not already used in a WhatsApp app, business verification, display name approval.
- One utility message template with a document header (the PDF) or a link, approved by Meta.
- Server module `src/modules/receipts/whatsapp.ts` calls Graph API `POST /{phone-number-id}/messages`, with a permanent system-user token in a Vercel environment variable. A `ReceiptDelivery` table records each attempt (`status`, `providerMessageId`, error), and a webhook route receives delivered and failed updates.
- Households need a phone number on record. Today only a few do.
- Cost: no monthly fee, but each template message is billed (India utility rate is on the order of a fraction of a rupee per message; check Meta's current rate card). Collectors would keep Stage 1 as a fallback.

## Security and privacy
- Token is 128 random bits; never the household id. Link shows name, amount and dates only. Expires when the festival closes.
- Public routes return the same "not available" page for unknown and expired tokens, so tokens cannot be probed. Rate limit per IP.
- Audit log entries for issue, cancel, send and download-by-staff.

## Tests
Unit: `isFullyPaid`, receipt numbering, expiry rule, token generation, snapshot builder. Integration against the local database: pay in full creates one receipt, partial does not, void cancels, pay again re-issues, closed festival hides the link.

## Rollout
Branch `receipts`. Local first, you test on your phone through your computer's network address, then push and PR. Migration is additive, so production applies it on deploy (take a live JSON export first).
