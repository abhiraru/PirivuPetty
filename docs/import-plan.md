# Plan: Excel import with festival, pledge and payment status

## Goal
The household import (Admin, Households, Import from Excel) can load a festival's pledges and payments from a sheet, so next year's or a new area's book can be added without typing.

## Decisions you made
- The **area and the festival must already exist** in the app. The import never creates them.
- No collector column. The payment goes to **the collector assigned to that area** for that festival.
- A **`festival` column replaces `year`**.
- `amount` stays: it is the **pledge**.
- A new **`paid`** column is what has been received. The status is worked out from it:
  - `paid` empty or 0: **Promised** (pledge only, nothing collected)
  - `paid` less than `amount`: **Partially paid** (pledge plus a payment of `paid`)
  - `paid` equal to `amount`: **Fully paid** (pledge plus a payment of the full amount)
- The payment date is the **import date**.
- A new **`payment method`** column (Cash, Cheque or Online) is **required whenever `paid` is more than 0**. Promised rows leave it empty.
- A new **`reference`** column carries the detail the app already requires: the **cheque number** for Cheque, the **transaction ID** for Online. Not needed for Cash.

## Columns
`name, phone, address, area, amount, paid, payment method, reference, festival` (name, address, area and festival are required).

## Row rules (a bad row is shown in the preview and skipped; good rows still import)
- Area not found: error. Festival not found, or the festival is CLOSED: error.
- Area has no collector assigned for that festival, or more than one: error (so cash never lands with the wrong person).
- `paid` greater than `amount`, or `paid` with no `amount`: error.
- `paid` more than 0 with no `payment method`, or a method that is not Cash, Cheque or Online: error.
- Cheque with no `reference`, or Online with no `reference`: error. An Online transaction ID that already exists in the app, or appears twice in the file: error.
- A `payment method` on a Promised row (paid empty or 0): error, to catch a mistake in the sheet.
- Household already has a pledge or a payment for that festival: **skipped**, listed in the preview. Nothing is overwritten or doubled.
- Same household and festival twice in the file: error.
- A row with no `amount`: the household is added (or matched) and nothing else.
- Household matching stays as today: name plus address, ignoring case and spaces.

## Preview and result
The preview shows counts and rupee totals: new households, pledges, payments, how many are Promised, Partial and Paid, skipped, errors. Nothing is saved until you confirm. Undo of an import keeps working.

## Non-goals
- No cheque bank or cheque date columns (a cheque is saved as Received and the details can be added in the app), no collector or date columns, no creating festivals or areas, no changing existing pledges.

## Effects on existing work
- The current live 2026-27 data is not touched. Re-importing the same Excel would skip all 48 rows because they already have pledges.
- The old `year` column and the "default year" box go away. The old behaviour of creating closed historical festivals is dropped.

## Steps
1. Update `docs/import-architecture.md` as approved. 2. Tests first for the row rules. 3. Build. 4. Test on local with a sample file. 5. You check it. 6. Push (Vercel applies the database migration in its build).
