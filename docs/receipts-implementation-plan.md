# Implementation plan: receipts (Stage 1), WhatsApp automation (Stage 2 later)

Builds on `docs/receipts-plan.md` (what and why) and `docs/receipts-architecture.md` (how). This file is the order of work.
Branch: `receipts`, in its own folder `../app-receipts` (a git worktree of the same repository), created from the latest `main`, which already contains the Diya 2.0 redesign and the PRESIDENT role. Nothing is pushed until you say so.

## Defaults I am assuming (change any before approving)
1. **Stage 1 only** now: PDF + mobile page + Send on WhatsApp (share sheet, with a `wa.me` fallback) + Download. Stage 2 (WhatsApp Cloud API) is planned separately after Stage 1 is live.
2. **One receipt per household per festival**, issued when valid payments reach the pledge (pledge above zero). It lists every payment (date, method, amount) and the total.
3. **Number format** `PP-2026-0001`: `PP`, the festival year, a running number per festival with no gaps.
4. **Wording:** English, with the committee name `PIRIVUPETTY festival committee` and a "computer generated, no signature needed" line, until you give the final text. Kept in one config file so changing it is a one-line edit.
5. **Cancel and re-issue:** a void, or a raised pledge that leaves the household short, cancels the receipt (reason logged). Paying the rest issues a new receipt with a new number.
6. **Who:** collector (own area), treasurer and admin can send, download and copy the link. PRESIDENT (read-only) can view and download, not send.
7. **Link life:** the private link works while the festival is not CLOSED. Reopening a festival makes links work again. Admin and treasurer can still reprint from the household page after it is closed.
8. **Imports count:** a row imported with `paid` equal to `amount` issues a receipt; undoing an import cancels the receipts it created.
9. **Backfill:** when the feature goes live, a script issues receipts for households that are already fully paid (dry run first).

## Milestones

### M0. Workspace (small)
- Worktree `../app-receipts` on branch `receipts` (done). Run `npm ci` there.
- Separate local database `festival_receipts` in the existing Docker Postgres, so this branch's migration never disturbs the database you use for other work. Own `.env` pointing at it.
- Run `prisma migrate deploy`, then load sample data with the existing `scripts/load-real-data.ts`. Dev server on port 3001.
- Done when: `npm run dev -- -p 3001` shows the app with the 50 households, and the existing tests pass.

### M1. Data model and pure rules, tests first (small)
- Prisma: `Receipt` (id, festivalId, householdId, number, seq, amount, token unique, snapshot Json, status ISSUED|CANCELLED, cancelReason, issuedAt, issuedById, cancelledAt) with a unique index on (festivalId, householdId) for ISSUED receipts, and `Festival.receiptSeq Int @default(0)`. One additive migration.
- `src/modules/receipts/rules.ts` (pure): `isFullyPaid`, `formatReceiptNumber`, `isReceiptAvailable(festivalStatus, receiptStatus)`, `newToken`.
- Tests for each rule, including edge cases: pledge zero, overpaid, voided payments, closed and reopened festival.
- Done when: tests pass, migration applies on a fresh database.

### M2. Issue and cancel inside the existing transactions (medium)
- `src/modules/receipts/service.ts`: `syncReceipt(tx, festivalId, householdId, actorId)` recomputes paid vs pledge and issues or cancels as needed. Number comes from an atomic increment of `Festival.receiptSeq` in the same transaction.
- Called from: `recordCollection`, `voidCollection`, `savePledge`, the import `commitImport` and `undoImport`.
- Snapshot builder (household, area, festival, committee text, payments, total) so receipts never change afterwards.
- `scripts/backfill-receipts.ts` (dry run by default, `--confirm` to write).
- Integration tests on the local database: pay in full issues one receipt; partial does not; second full payment does not double-issue; void cancels; pay again re-issues a new number; raised pledge cancels; import with paid equal to amount issues; undo import cancels; numbers have no gaps under two payments at once.
- Done when: all pass and the existing 156 tests still pass.

### M3. Public receipt page and PDF (medium)
- Add `@react-pdf/renderer` (or `pdf-lib`, whichever fits Vercel's size limit better in a quick test).
- `/r/[token]`: mobile-first receipt page; `noindex`, `Cache-Control: no-store`; same "not available" page for unknown, cancelled or closed-festival tokens; simple per-IP rate limit.
- `/r/[token]/pdf`: the PDF from the snapshot. `/api/receipts/[id]/pdf`: staff reprint, role-checked.
- Done when: opening a token on a phone shows the receipt, PDF downloads, expired and fake tokens show the same message.

### M4. Staff screens (medium)
- A `ReceiptActions` component on the household page (collector, treasurer, admin): "Receipt ready" with **Send on WhatsApp** (`navigator.share` with the PDF; fallback `wa.me` with the link and a ready message), **Download**, **Copy link**; hidden until fully paid; shows "Cancelled" with reason when relevant.
- After a payment that completes a household, show "Receipt ready: send it now" with the same buttons.
- A small "Receipt" indicator in the household lists.
- Audit log entries for issue, cancel, send, staff download.
- Done when: you can pay a household in full on the local app and send the receipt to your own WhatsApp from your phone (through your computer's network address).

### M5. Verification (small)
- Type check, lint, all tests, production build; preview build (no database steps).
- Manual checklist on a phone-width browser and a real phone: issue, send, download, void, re-issue, close festival (link stops), reopen (link works), PRESIDENT view-only, collector cannot open another area's household receipt.
- Done when: every item passes or is listed as a known issue.

### M6. Release (small)
- Push `receipts`, open the PR, check the Vercel preview.
- Before merging: export live to JSON (same as before). The migration is additive; production applies it on deploy.
- After deploy: run the backfill dry run against live, show you the list, then `--confirm` if you agree. Check one receipt link on a phone.

### M7. Stage 2: automatic WhatsApp (separate plan and approval, later)
Only if you want it. Needs your Meta setup (business account, dedicated number, approved template), then a `ReceiptDelivery` table, a Graph API sender and a webhook. Not started in this branch.

## Risks
- Two payments recorded at the same moment for one household: handled by the unique index and the in-transaction counter; covered by a test.
- Households with no phone number: the share sheet lets the collector pick any contact, so it still works.
- Token links forwarded to others: they show only name, amount and dates, and stop at festival close.
- Free-plan limits: PDFs are generated on demand with no storage; the library is checked for size before committing to it.
- Working in a second folder: `npm ci` there, its own `.env`, its own database; no shared state with the other work.

## What I need from you
Approve this plan, or change any of the nine defaults. Open item that needs your words, not a default: the final receipt wording (committee name, any registration number, any signature line).

## Status (M0 to M5 done, locally)
Built and tested on branch `receipts`. Not pushed. WhatsApp (share button and Stage 2) is deliberately not in this branch.

Differences from the plan above, and why:
- **No per-IP rate limit** on the public link. The token is 128 random bits, so guessing is not feasible, and an in-memory limiter does not work across serverless instances. Unknown, cancelled and closed links all return the same 404.
- **Import undo deletes** the receipts of households that the import created (the household itself is deleted, and the database would refuse otherwise), so those numbers leave a gap. For households that already existed, the receipt is re-checked and cancelled if needed.
- **Extra payment after issue:** the receipt is refreshed in place (same number and link) instead of being cancelled and re-issued.
- **Receipt indicator in household lists:** skipped for now; the receipt strip is on the household page.
- **PRESIDENT:** can view and download; the Copy link button is hidden for read-only roles.
- Found and fixed during testing: two simultaneous payments for one household deadlocked on a database lock; the lock level was changed and a test now guards it.

Still to do (M6, after your local testing): live JSON export, push, PR, deploy, then `scripts/backfill-receipts.ts` (dry run first) against live.
