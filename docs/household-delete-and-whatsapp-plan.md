# Plan: delete household, WhatsApp to the household's own chat

Branch: `household-delete-whatsapp` (from `receipts`; the PR for `receipts` is open, so this stacks on it).

## 1. Delete household
- **Who:** admin (any household), collector (only households in an area assigned to them in the active festival).
- **When allowed:** the household has no payments in any festival (valid or voided) and no receipts. A promise on its own does not block it: it is deleted with the household after a confirmation that shows the promise amount. Anything with money history cannot be deleted; use Disable (admin) instead.
- **How:** "Delete household" at the bottom of the Edit sheet, in a danger section; two-step confirm inside the page (type nothing, press "Yes, delete"). Server re-checks everything. The audit log keeps a snapshot of the household and its promise.
- **Not in scope:** undo, deleting households that have payments, bulk delete.

## 2. WhatsApp
Facts: a phone cannot attach a file and open one specific chat at the same time. The share sheet (what you see now) takes the PDF but always asks you to pick the contact. The `wa.me/<number>` link opens that number's chat, even if the number is not saved in the collector's phone, with the message already typed, but cannot attach the PDF.
- **Send on WhatsApp (main button, household has a phone):** opens the household's chat with a ready message: "Dear <name>, thank you for your contribution of ₹X. Your receipt PP-2026-0001: <private link>". The household taps the link to see and download the PDF. 10-digit numbers get +91.
- **Share PDF (secondary button):** the current share sheet with the file, for when you want to attach the PDF itself.
- **No phone number saved:** the main button asks to add one (opens Edit details) and Share PDF still works.
- Needs the live site address (https) so the link opens on the household's phone; on local testing the link points to the computer's address and will not open elsewhere.
- Automatic sending without the collector pressing anything (WhatsApp Cloud API) stays a later stage.

## Tests
Delete rules by role, area, payments, receipts and promise; message and number formatting.
