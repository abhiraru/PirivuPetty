# Architecture: import with pledges and payments

## Files changed (all under `src/modules/imports/` unless noted)
- `parse.ts`: columns become `name, phone, address, area, amount, paid, payment method, reference, festival`. Header aliases: `method`, `mode`, `txn id`, `cheque no`. Header aliases kept (`household name`, `mobile`, and so on). `year` is no longer read.
- `validate.ts`: converts `amount` and `paid` to paise and applies the pure rules (paid > amount, paid without amount, duplicates in the file). A new pure function `paymentStatus(amount, paid)` returns `PROMISED | PARTIAL | PAID`. This is what the tests cover.
- `service.ts`:
  - `planImport` (read only) looks up festivals, areas and the area's collector from `AreaAssignment`, and returns per-row errors and skips, plus the counts and totals for the preview.
  - `commitImport` runs in one transaction: find or create households, create the `Pledge`, and if `paid > 0` create a `Collection`.
- `actions.ts`: drops `defaultYear`; the row shape carries `festival` and `paidPaise`.
- `src/app/(admin)/admin/households/import/*`: wizard shows status counts and totals; template sheet updated.

## Data model
One small schema change: add nullable `importBatchId` to `Pledge` (with a relation to `ImportBatch` and an index), so Undo can remove the pledges an import created. This is a new migration. Existing rows get null. `vercel-build` already runs `prisma migrate deploy`, so live is updated on the next deploy.

## Records created per row
- Pledge: festival, household, amount, `importBatchId`.
- Collection (only if paid > 0): festival, household, collector = the area's assigned collector, `amount = paid`, `mode` from the sheet, `txnId` (Online) or `chequeNo` with `chequeStatus = RECEIVED` (Cheque), `collectedOn = now`, `recordedById = admin`, `imported = true`, `importBatchId`.
Undo deletes both, and still refuses if a household in the batch now has activity that was not part of it.

## Payment method rules
The same rules as the app's own `collectionSchema` (Online needs a transaction ID, Cheque needs a cheque number), checked in `validate.ts`. Online transaction IDs are also checked against existing payments in `planImport`, because `Collection.txnId` is unique, and for repeats inside the file.

## Choices and why
- Festival matched by name (for example "Festival 2026-27") or by year number; case and spaces ignored. Name is the real identifier now that years can look like 2026-27.
- Collector and festival lookups happen once per import, not per row, so a 500-row file is fast.
- Errors are per row, never all-or-nothing, matching how the importer already behaves.

## Risks
- Wrong festival chosen by typo: blocked, because an unknown festival is an error, never auto-created.
- Importing into a closed year: blocked.
- Double import of the same file: every row is skipped as already pledged.
- Migration on live: additive and nullable, so safe. Take a JSON export first, as we did before.
- Collector assignments: if an area has two collectors, those rows are errors; assign one, or enter them by hand.

## Testing
Unit tests for `paymentStatus` and the row rules. Then a run on local with a sample file covering Promised, Partial, Paid, unknown area, unknown festival, duplicate, and an area with no collector. Check balances and the collector's page.
