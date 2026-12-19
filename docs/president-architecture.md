# Architecture Plan: `PRESIDENT` (Read-Only Oversight) Role

## 1. System Approach
Follow the existing modular monolith pattern: reuse existing domain `queries.ts`, `treasury/balances.ts`, `reports/build.ts`, and `reports/overview.ts` directly inside a new `(president)` Next.js route group, while enforcing read-only boundaries at **three independent layers**:
1. **Schema & User Creation:** PostgreSQL `Role` enum + Zod validation.
2. **Server Actions, Services & API Routes:** Explicit role allowlists (`assertRole` / `requireRole`).
3. **UI Components:** `readOnly` props and zero mutation forms rendered inside `(president)` routes.

---

## 2. Data Model Changes (`prisma/schema.prisma`)
Extend the `Role` enum:
```prisma
enum Role {
  ADMIN
  TREASURER
  COLLECTOR
  PRESIDENT
}
```
- **Migration:** Additive PostgreSQL enum migration (`ALTER TYPE "Role" ADD VALUE 'PRESIDENT';`). Safe for existing data and reversible only by ensuring no `PRESIDENT` rows remain before rollback.
- **No new tables needed:** President reads the exact same `Festival`, `Household`, `Pledge`, `Collection`, `Handover`, `BankTransaction`, `Expense`, `OtherIncome`, and `AuditLog` models.

---

## 3. Permissions, Auth & API Matrix

| Capability / Endpoint | `ADMIN` | `TREASURER` | `COLLECTOR` | `PRESIDENT` |
|---|---|---|---|---|
| Home route (`ROLE_HOME`) | `/admin` | `/treasurer` | `/collector` | `/president` |
| Own account & password (`/account`) | Yes | Yes | Yes | Yes |
| Executive overview & charts | Yes | No (Fund only) | Own area | **Yes (read-only)** |
| Fund balances & collector holdings | Yes | Yes | Own holding | **Yes (read-only)** |
| Households list & full ledgers | Yes | Yes | Own area | **Yes (read-only)** |
| Expenses & bill attachments (`/api/bills/[id]`) | Yes | Yes | No | **Yes (read-only)** |
| Handovers, cheques, bank, other income | Reports/Fund | Full R/W | Own handover | **Yes (read-only)** |
| Year-end checklist & closing check status | View + Close | View + Count | No | **Yes (read-only)** |
| All 8+ Reports + Excel (`/api/reports/[id]/export`) | Yes | Yes | No | **Yes (read-only)** |
| Audit log | Yes | No | No | **Yes (read-only)** |
| Any write action (pledge, pay, void, expense, handover, bank, festival, area, household, user, import) | Per role | Per role | Per role | **BLOCKED (ForbiddenError)** |
| Full raw DB Excel backup (`/api/backup/export`) | Yes | No | No | No (Admin-only) |

### Key Permission Fixes Required
1. `src/lib/permissions.ts`: Add `PRESIDENT: "/president"` to `ROLE_HOME`.
2. `src/modules/users/schema.ts`: Expand `role` enum to `z.enum(["TREASURER", "COLLECTOR", "PRESIDENT"])`.
3. `src/modules/users/actions.ts`: Add `"PRESIDENT"` to `changePasswordAction` (`requireRole("ADMIN", "TREASURER", "COLLECTOR", "PRESIDENT")`).
4. `src/modules/households/service.ts`: Change `if (user.role === "TREASURER")` guard in `createHousehold()` to an explicit allowlist:
   `if (user.role !== "ADMIN" && user.role !== "COLLECTOR") throw new Error("Only admins and collectors can add households.");`
5. `src/modules/collections/access.ts`: Keep `canWorkOnArea()` strictly for write capability (`ADMIN | TREASURER | COLLECTOR`), and add `canViewHousehold(user, areaId, assignedAreaIds)` (or allow `PRESIDENT` in read-only ledger queries only) so `PRESIDENT` passes view checks in `HouseholdWork` without gaining write access in `loadWorkContext()`.
6. `src/app/api/reports/[id]/export/route.ts` & `src/app/api/bills/[id]/route.ts`: Update `requireRole("ADMIN", "TREASURER")` → `requireRole("ADMIN", "TREASURER", "PRESIDENT")`.

---

## 4. Route & Component Structure

### Navigation (`src/lib/nav.ts`)
Add `PRESIDENT_GROUPS` (used by `(president)/president/layout.tsx` and `/account`):
- **Overview:** `Overview` (`/president`), `Fund summary` (`/president/fund`)
- **Operations & Money:** `Households` (`/president/households`), `Expenses & bills` (`/president/expenses`), `Treasury activity` (`/president/treasury`)
- **Governance:** `Reports` (`/president/reports`), `Audit log` (`/president/audit`)

### `(president)` Route Group (`src/app/(president)/president/`)
- `layout.tsx`: Guards `user.role !== "PRESIDENT"`, renders `AppShell` with `PRESIDENT_GROUPS` and active festival badge.
- `loading.tsx`: Renders `<PageSkeleton />`.
- `page.tsx`: Executive Overview — festival picker (`resolveFestival(sp.festival)` so President can also inspect past years!), 5 KPI cards, collector/mode/expense/year-over-year/timeline charts, and Needs Attention feed (linking to `/president/reports/*`).
- `fund/page.tsx`: Renders `<FundDashboard />` with a read-only header.
- `households/page.tsx` & `households/[id]/page.tsx`:
  - `WorkListPage` gains `readOnly?: boolean` (hides `Record` payment action on rows/cards while keeping search, status chips, progress bars, and clickable names).
  - `HouseholdWork` gains `readOnly?: boolean` (or derives `const readOnly = user.role === "PRESIDENT"`): hides `PledgeForm`, `Record payment` `Sheet`, `VoidForm`, and hides sticky mobile payment bar on `[id]/page.tsx`.
- `expenses/page.tsx`: Read-only expense ledger with KPI strip (`Total spent`, `From cash`, `From bank`, `Bills attached`), optional category filter, `StatusChip` for voided rows, and `View bill` links (`/api/bills/[id]`) — zero Add/Void/Category forms.
- `treasury/page.tsx`: Clean sectioned read-only overview of:
  1. Pending & recent **Collector Handovers** (`pendingHandovers`, `recentHandovers`)
  2. **Cheques** status summary & list (`listCheques`)
  3. **Bank Deposits & Withdrawals** (`listBankTransactions`)
  4. **Other Income** (`listIncome`)
  5. **Year-End Close & Closing Check** (`<CloseChecklist festival={f} canClose={false} />`)
- `reports/page.tsx` & `reports/[id]/page.tsx`: Reuses `<ReportsIndex basePath="/president" />` and `<ReportScreen basePath="/president" />`.
- `audit/page.tsx`: Extracts a shared `<AuditLogView basePath="/president/audit" ... />` (shared with `/admin/audit`) so President can filter and inspect all audit trail records.

---

## 5. Risks & Mitigations
- **Risk: Accidental write UI leakage in shared components.**
  - *Mitigation:* Explicitly enforce `readOnly` in `WorkListPage` and `HouseholdWork`, and enforce `requireRole` / `assertRole` on every Server Action (`modules/*/actions.ts`) and service (`modules/*/service.ts`) so even a crafted POST request from a `PRESIDENT` session fails with `ForbiddenError`.
- **Risk: `canWorkOnArea` used by both reads (`HouseholdWork`) and writes (`loadWorkContext`).**
  - *Mitigation:* Split or add explicit `canViewArea` for read-only ledger display while keeping `canWorkOnArea` (or `loadWorkContext`) strictly denying `PRESIDENT`. Add unit tests in `access.test.ts` and `permissions.test.ts` asserting `PRESIDENT` read vs. write boundaries.
- **Risk: Next.js static/dynamic route params & enum migration on local/Vercel DB.**
  - *Mitigation:* Standardize `searchParams: Promise<...>` per Next.js 16, run `npx prisma migrate dev` locally and verify `scripts/vercel-build.sh` runs `migrate.ts` cleanly on deployment.
