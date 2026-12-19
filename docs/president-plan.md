# Plan: Add `PRESIDENT` (Read-Only Oversight) Role

## 1. Goal
Add a new **`PRESIDENT`** role to PIRIVUPETTY so the organization's president can monitor everything happening across festival collections, pledges, household ledgers, expenses (including bill attachments), handovers, cheques, bank movements, other income, audit logs, and all reports/exports across both **mobile** and **laptop** screens—while being strictly **unable to create, edit, approve, void, import, or close** any data.

## 2. Scope
- **Database & Auth:** Add `PRESIDENT` to the Prisma `Role` enum, add `ROLE_HOME.PRESIDENT = "/president"`, allow `PRESIDENT` in `changePasswordAction`, and allow `ADMIN` to create/enable/disable/reset passwords for `PRESIDENT` accounts under `/admin/users`.
- **Server-Side Read-Only Enforcement:**
  - Keep every mutating server action and service method blocked for `PRESIDENT` (explicit allowlists, closing any implicit gaps like `createHousehold` checking only `TREASURER`).
  - Allow `PRESIDENT` on read-only API endpoints (`/api/reports/[id]/export`, `/api/bills/[id]`), while keeping `/api/backup/export` and `/admin/households/import/template` Admin-only.
- **President Portal (`/president/*`) — Diya 2.0 Mobile & Laptop UI:**
  - `/president`: Executive Overview (KPIs, collector/mode/expense/year-over-year/timeline charts, attention alerts, festival selector).
  - `/president/fund`: Read-only Fund & Balances summary (Net Fund, `"Where the money is"` bar, collector cash holdings).
  - `/president/households` & `/president/households/[id]`: Read-only Household directory & individual household ledger (this year's pledge/payments + earlier years, no Record/Void/Pledge forms).
  - `/president/expenses`: Read-only Spending & Bills ledger (summary KPIs, category filter, clickable bill photo/PDF viewer, no Add/Void buttons).
  - `/president/treasury`: Read-only Treasury activity view covering Collector Handovers (pending & history), Cheques status pipeline, Bank deposits/withdrawals, Other Income, and Year-End Closing Check readiness.
  - `/president/reports` & `/president/reports/[id]`: Full access to all reports with filtering, paging, print, and Excel download.
  - `/president/audit`: Read-only Audit Log viewer (who changed what and when).
- **Shared Navigation & Components:**
  - Add `PRESIDENT_GROUPS` to `src/lib/nav.ts` so `/president/*` and `/account` preserve the grouped sidebar (laptop) and modal drawer (mobile).
  - Parameterize shared UI components (`WorkListPage`, `HouseholdWork`, `AuditLogView`) with `readOnly` support instead of duplicating query/render logic.
- **Tests:** Update and expand unit tests (`permissions.test.ts`, `access.test.ts`, `users/schema.test` if applicable, and service guard tests) to verify `PRESIDENT` can read everywhere and is rejected on every write path.

## 3. Non-Goals
- No approval/sign-off workflows for President (purely read-only oversight).
- No changes to financial formulas, closing rules, or Admin/Treasurer/Collector capabilities.
- No changes to `/api/backup/export` (remains Admin-only since it exports raw DB tables and writes a system audit event).
- No custom mobile bottom-tab bar for President (uses the same responsive grouped sidebar + mobile drawer shell as Admin and Treasurer).

## 4. Implementation Steps (After Plan & Architecture Approval)
1. **Schema & Core Auth/Permissions:** Add `PRESIDENT` to `prisma/schema.prisma` (`Role` enum) + generate migration; update `ROLE_HOME`, `changePasswordAction`, `createUserSchema`, `UserForms.tsx`, and `admin/users/page.tsx`.
2. **Security Audit & Service Guards:** Tighten `createHousehold`, `canWorkOnArea` / `canReadHousehold`, and verify every write action/service rejects `PRESIDENT`; enable `PRESIDENT` on `/api/reports/[id]/export` and `/api/bills/[id]`.
3. **Shared Read-Only Components:** Update `WorkListPage` (`readOnly` prop), `HouseholdWork` (`readOnly` mode hiding Pledge/Collection/Void forms), and extract reusable read-only `AuditLogView` / `OverviewView` / `Report` helpers if needed.
4. **President Route Group `(president)` & Navigation:** Add `PRESIDENT_GROUPS` in `src/lib/nav.ts`, `src/app/(president)/president/layout.tsx`, `loading.tsx`, and all `/president/*` pages (`page.tsx`, `fund`, `households`, `households/[id]`, `expenses`, `treasury`, `reports`, `reports/[id]`, `audit`).
5. **Verification:** Run `prisma migrate`, `tsc --noEmit`, `npm run lint`, `npm test`, `npm run build`, and manually verify in the local dev server across Laptop & Mobile viewports.

## 5. Open Decisions (Confirm Before Build)
1. **Audit Log visibility:** Should `PRESIDENT` have access to `/president/audit` (recommended: **Yes**, since it fulfills full transparency into everything happening without edit rights)?
2. **Treasury visibility:** Should `PRESIDENT` view Handovers, Cheques, Bank transactions, Other income, and Year-End readiness on a single tabbed/sectioned `/president/treasury` page (recommended for cleaner 7-item nav) or separate sidebar links like Treasurer?
3. **Full Excel Backup (`/api/backup/export`):** Confirm keeping raw database backup Admin-only while giving President all formatted Excel reports (`/api/reports/[id]/export`).
