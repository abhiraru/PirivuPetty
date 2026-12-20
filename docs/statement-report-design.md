# Design: collector statement report (admin and collector)

## What is wrong today (found in the code)
1. One page stacks three tables: summary, "Households not paid", "Payments taken". The filter bar is shared, so choosing Method only changes the last table. The household table stays on screen and the filtered result is far below.
2. The "Status" dropdown belongs to the households table, but the word means different things elsewhere (in Payments it is the cheque status). Two meanings, one word.
3. "Households not paid" also lists *Partly paid* and *No promise yet* households, so the title is wrong.
4. Statuses in the data: Paid in full, Partly paid, Not paid, No promise yet, Declined (promise 0), Paid, no promise. Partly paid exists but has no clear place in the report.
5. Paging is per table, so three pagers on one page.

## Design
One report, three views chosen by a switch at the top (Summary | Payments | Follow-up). Only one view shows at a time, with its own filters, totals and a single pager.

**Summary (default)**: today's summary table (admin: one row per collector; collector: their own row). Above it, KPI cards: Promised, Collected (cash / cheque / online), Not yet paid.

**Payments**: payments taken, newest first.
- Filters: Method (Cash, Cheque, Online), Collector (admin only), Area (admin only), date range, search (name, transaction ID).
- Columns: Date, Household, Area, Method, Transaction ID / cheque no., Cheque status (blank for cash and online), Amount.
- Total row for the filtered rows; paging with rows-per-page.

**Follow-up** (replaces "Households not paid"): households that still owe or have no promise.
- Filters: Status (Not paid, Partly paid, No promise yet), Collector and Area (admin only), search.
- Columns: Household, Phone, Area, Promised, Paid, Still to pay, Status chip. Sorted by amount still to pay.
- Total row and paging.

Rules:
- The filters shown depend on the view, so Method never appears next to households.
- The view is in the address (`?view=payments`), so filtered links can be shared, and the Excel export gives the view being looked at with its filters.
- Wording: use "Partly paid" everywhere (one spelling), and the title "Households to follow up".
- A collector sees the same three views for their own area only: no Collector or Area dropdowns, no festival picker.

## Build size
Small to medium: split tables by `view` in `ReportScreen` for the collectors report only (other reports unchanged), rename the cheque status column, tests for view switching and filters.

## Addendum: the same design for every report (approved)
- Any report with several tables now shows one at a time behind a view switch (`?view=...`); each view has its own filters, search, date range, totals and pager. Single-table reports look the same minus the switch.
- Views: Collector statements = Summary, Payments, Follow-up (+ Direct to treasurer if any); Expenses = By category, All expenses; Other income = By source, All income; Books = Cash book, Bank book; Year summary = This year, Other years. Collection by area, Pending households, Payments and Cheques are single views.
- Headline figures (KPI cards) above the views for Collector statements, Collection by area, Pending households and Payments.
- Excel export gives the view on screen with its filters. Collector scope hides the Collector and Area filters and columns.
- Wording: "Households to follow up", "Partly paid", "Cheque status".
