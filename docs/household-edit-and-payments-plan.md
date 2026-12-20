# Plan: household editing, payment rules, payment-method filters

Branch: `receipts` (same worktree). Nothing pushed.

## Goals
1. **Collector can edit households in their own area** (name, phone, address, notes) from the household page. Admin keeps full edit (also area, active flag). Better edit screen on mobile.
2. **Hide "Record payment" once a household has paid in full** (pledge above zero and paid >= pledge). To take more money, raise the promise first; then the button returns. Enforced on the server too, not only hidden.
3. **Payment-method filter** (All / Cash / Cheque / Online) in admin reports and for collectors.
4. **Transaction ID column** in reports (cheque number or online transaction ID, "Reference").

## Design
- Edit: an "Edit details" button on the household page (admin and collector), opening the existing sheet pattern with `HouseholdForm`. Collector sees area as read-only text. `saveHouseholdAction` allows COLLECTOR when the household's area is assigned to them in the active festival; the service re-checks and ignores any area change by a collector. Audit entry `household.update` already exists. Duplicate name+address check also applied on edit.
- Receipts keep the name/address frozen at issue. Rule: an edit does not change an issued receipt (a "reissue" option is not in this plan).
- Full payment: `recordCollection` rejects when balance is 0 ("Already paid in full. Raise the promise to take more."). Overpayment above balance is already handled as today. UI: Record payment button and the mobile shortcut are hidden when fully paid; a short note points to "Change promise".
- New report **"Payments"** (all valid and bounced payments): Date, Household, Area, Collector, Method (filter), Reference (cheque no / transaction ID), Status (filter), Amount; totals row. Also Reference column added to the Cheques report (already has cheque no) and to Cash/bank book rows via this report. Admin, treasurer and president see it in Reports.
- Collector: new "My payments" page in the collector menu, listing only their area's payments with the same method filter and a Reference column.

## Non-goals
Reissue receipts after an edit; collectors changing area or deactivating; editing payments (only void, as today); WhatsApp changes.

## Risks
- Blocking payments at balance 0 also blocks the import/other paths? No: import and treasurer flows are unchanged except `recordCollection`. Treasurer/admin get the same block (consistent rule).
- Tests: rules for edit permission by area, full-payment block, report rows and filters.
