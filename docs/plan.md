# Plan: replace test data with the real 2026 collection book

## Goal
Live (Neon) and local both contain only this year's real data from `DAKSHINAMURTHY BOOK NO 3.xlsx`: one collector (Nidhin), one area (Dhakshinamoorthy Nagar), the households in the book and their 2026 pledges. All test, demo and old data is gone.

## Scope
1. Back up the live database (`npm run backup`) before anything is deleted.
2. Local first: wipe local data, load the Excel, check the result, run the app and look at it.
3. After you check it: repeat the same steps on live (Neon), then verify the live site.

## Decisions you already made
- Keep only the `admin` account. Every other user, area, household, festival, pledge, collection, expense, handover, bank entry, other income, audit row and import batch is deleted.
- Excel amounts are **pledges only**. Nothing is recorded as collected; Nidhin records payments in the app.
- Area name is **Dhakshinamoorthy Nagar** (the Excel says DAKSHINAMURTHY; it is renamed on load).

## What gets loaded
- Festival: "Festival 2026", year 2026, ACTIVE, opening cash and bank 0.
- Area: Dhakshinamoorthy Nagar.
- Collector: Nidhin (username `nidhin`), assigned to the area for 2026.
- 50 households (Excel rows 2-51). Row 52 is blank and ignored.
  - 48 have an amount, so 48 pledges, total Rs 48,850.
  - SUBRAMANNIAN NAIR (row 25) has no amount: household only, no pledge.
  - NARAYANAN (row 44) has no area and no amount: put in Dhakshinamoorthy Nagar, no pledge.

## Non-goals
- No app code or schema changes. No collections, expenses or opening balances.
- No other collectors or the treasurer yet.

## Open items for you
- Nidhin's password: I will generate a strong one and show it once at the end, unless you give one.
- Are Narayanan and Subramannian Nair correctly included with no amount yet? (Assumed yes.)

## Steps
1. Write the loader script `scripts/load-real-data.ts` (wipe plus load, one transaction, dry-run by default, refuses to run without `--confirm`).
2. Backup live. Run on local, verify counts and total.
3. You review locally. 
4. You say go: run on live, verify counts and the live site, check `/api/health`.
