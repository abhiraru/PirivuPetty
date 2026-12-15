# Architecture: real-data load

## Approach
One TypeScript script, `scripts/load-real-data.ts`, run with `tsx`. It reuses the app's Prisma client, `bcryptjs` for Nidhin's password and the app's `rupeesToPaise` helper, so data matches what the app writes.
Local: `npx tsx scripts/load-real-data.ts`. Live: `npm run neon -- npx tsx scripts/load-real-data.ts` (same pattern as the other Neon commands).

## Why a script, not the app's import page
The app importer does not make a festival, collector or assignment, and it cannot wipe. A script does everything in one transaction, so a failure leaves the database as it was.

## Flow (single `prisma.$transaction`)
1. Safety: print the target database host. Without `--confirm` it only reports what it would delete and add (dry run). It requires the `admin` user to exist.
2. Delete in foreign-key order: AuditLog, Handover, BankTransaction, Expense, OtherIncome, Collection, Pledge, AreaAssignment, Household, Area, Festival, ImportBatch, ExpenseCategory is kept (needed by the app), all users except `admin`.
3. Create: festival 2026 ACTIVE, area, user `nidhin` (COLLECTOR, bcrypt hash), assignment, households, pledges (amount in paise).
4. Read the Excel with `exceljs`: trim names and addresses, blank area becomes the new area, skip blank rows.
5. Check inside the transaction: 50 households, 48 pledges, total 4,885,000 paise, 1 area, 2 users. Any mismatch rolls everything back.

## Data model
No schema change. Money is integer paise, as elsewhere.

## Risks and answers
- Wiping the wrong database: the host is printed, `--confirm` is required, and live is a separate command. A backup is taken first.
- Vercel runs old data in the meantime: none, the data is in Neon. The deployed app needs no redeploy because no code changes.
- Demo tool or seed re-adding data: the demo loader is a manual admin action, not automatic. `prisma/seed.ts` runs only when `ADMIN_PASSWORD` is set in Vercel; it only ensures the admin exists.
- Excel dates: none are in the file, so pledges carry the load time.
- Rollback: restore from the backup with `npm run restore`.
