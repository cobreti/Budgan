# Test plan: CSV transaction import

## Objective
Every transaction in a CSV statement is imported into an account and listed in its transactions table with the right description and amount.

## Environment
- PWA dev build: `cd web && npm run serve:pwa`, then http://localhost:4230/en
- A fresh browser profile, or site data cleared for localhost:4230. The PWA keeps data in the browser, so **clearing it deletes any accounts already there**.
- English locale.

## Test data
[`test-data/csv-import-transactions/statement-jun-sep-2026.csv`](../test-data/csv-import-transactions/statement-jun-sep-2026.csv)

- 120 transactions, 2026-06-01 to 2026-09-30, one card number.
- Preamble line, blank line, then the header `Item No,Card No,Transaction Date,Statement Date,Transaction Amount,Description`.
- 7 monthly recurring series (28 transactions) and 92 other purchases.
- No two rows share date, amount and description, so none may be skipped as a duplicate.

| Month | Rows | Sum of CSV amounts | Sum of displayed amounts |
|---|---|---|---|
| 2026-06 | 30 | 2 089.41 | -2 089.41 |
| 2026-07 | 30 | 2 404.09 | -2 404.09 |
| 2026-08 | 30 | 1 959.50 | -1 959.50 |
| 2026-09 | 30 | 1 790.91 | -1 790.91 |
| **Total** | **120** | **8 243.91** | **-8 243.91** |

## Amount and date rules
- The account is of type **Credit**, so each displayed amount is the CSV amount **with its sign flipped**: a purchase of `165.15` shows as `-165.15`, a payment of `-2300.00` shows as `2 300.00`.
- Amounts show 2 decimals, with a space as thousands separator.
- CSV dates `YYYYMMDD` show as `YYYY-MM-DD`.
- The card number shows exactly as in the file, single quotes included.

## Steps

### 1. Create the account
1. On the home page, in the **Accounts** card, click **New Account**.
2. Enter the name `CSV Import Test` and select account type **Credit**.
3. Under **Columns mapping**, click **Choose CSV file** and pick the test data file.
4. Map the columns:

| Field | Column to select | Expected example |
|---|---|---|
| Card number column | card_no | `'4539876512340098'` |
| Date inscription column | transaction_date | `20260601` |
| Amount column | transaction_amount | `165.15` |
| Description column | description | `FRUITERIE VERTE QC` |

5. Check that **Common format** is `YYYYMMDD` and **Preview** shows `2026-06-01`.
6. Click **Create**.

**Expected:** no validation error; the home page lists `CSV Import Test`.

### 2. Import the file
1. Open `CSV Import Test`, then click **Import File**.
2. Click **Choose CSV files**, pick the test data file, then click **Import**.

**Expected:** no error and no "duplicate transaction(s) skipped" warning; the app returns to the account page.

### 3. Check the count
1. Open the **Transactions** tab with **All** selected.
2. Read the pager, then go to the last page.

**Expected:** `Page 1 of 5`; pages 1 to 4 hold 25 rows, page 5 holds 20, for 120 in total. The default order is newest first.

### 4. Check every transaction
1. Go back to page 1.
2. Run this in the browser console. It walks all pages and copies the rows to the clipboard. (From an automation tool without `copy`, return `JSON.stringify(out)` instead.)

```js
const out = [];
while (true) {
  document.querySelectorAll('.transaction-table__table tr.mat-mdc-row').forEach((tr) => {
    const [card, date, description, amount] = [...tr.cells].map((c) => c.textContent.trim());
    out.push({ card, date, description, amount });
  });
  const next = document.querySelector('[data-testid="next-page-button"]');
  if (next.disabled) break;
  next.click();
  await new Promise((resolve) => setTimeout(resolve, 500));
}
copy(JSON.stringify(out));
```

3. Save the clipboard to `rows.json` outside the repository, then run this from the repository root with the path to that file:

```bash
python3 - /path/to/rows.json <<'PY'
import csv, json, sys
from collections import Counter
lines = open('test-data/csv-import-transactions/statement-jun-sep-2026.csv').read().splitlines()[2:]
def money(a): return f'{-float(a):,.2f}'.replace(',', ' ')
expected = Counter((r['Card No'], f"{r['Transaction Date'][:4]}-{r['Transaction Date'][4:6]}-{r['Transaction Date'][6:]}",
                    r['Description'], money(r['Transaction Amount'])) for r in csv.DictReader(lines))
actual = Counter((r['card'], r['date'], r['description'], r['amount']) for r in json.load(open(sys.argv[1])))
print('expected', sum(expected.values()), 'actual', sum(actual.values()))
print('missing', list((expected - actual).elements()))
print('extra', list((actual - expected).elements()))
PY
```

**Expected:** `expected 120 actual 120`, `missing []`, `extra []`.

### 5. Check the recurring transactions
In the table, sort by **Description** and find each series below.

| # | Displayed description | Displayed amount | Dates |
|---|---|---|---|
| 1 | `MAPLEVIEW APARTMENTS RENT` | -1 450.00 | 2026-06-01, 2026-07-01, 2026-08-01, 2026-09-01 |
| 2 | `FIBERLINK INTERNET MONTREAL QC` | -79.95 | 2026-06-05, 2026-07-05, 2026-08-05, 2026-09-05 |
| 3 | `NORTHCELL MOBILE BILL` | -62.10 | 2026-06-09, 2026-07-09, 2026-08-09, 2026-09-09 |
| 4 | `IRONWORKS FITNESS LAVAL QC` | -34.50 | 2026-06-12, 2026-07-12, 2026-08-12, 2026-09-12 |
| 5 | Varies by month (see Dates) | -16.99 | 2026-06-15 `STREAMBOX *A1X9 MONTREAL QC`<br>2026-07-15 `STREAMBOX *B7K2 MONTREAL QC`<br>2026-08-15 `STREAMBOX *C3M5 MONTREAL QC`<br>2026-09-15 `STREAMBOX *D8P4 MONTREAL QC` |
| 6 | `SHIELDLINE INSURANCE PREMIUM` | -118.40 | 2026-06-20, 2026-07-20, 2026-08-20, 2026-09-20 |
| 7 | `PAYMENT RECEIVED - THANK YOU` | 2 300.00 | 2026-06-25, 2026-07-25, 2026-08-25, 2026-09-25 |

**Expected:** each series has exactly 4 rows with these dates, descriptions and amounts.

### 6. Check the balance
1. Sort by **Date**, newest first.
2. Read the **Balance** of the top row on page 1.

**Expected:** `-8 243.91` (no balance snapshot is set, so the balance starts at 0).

### 7. Import the same file again
Repeat step 2, then return to the **Transactions** tab.

**Expected:** "This file has already been imported to this account."; still 5 pages and 120 transactions.

## Pass criteria
All expected results of steps 1 to 7 are met. Any missing, extra or altered transaction is a failure.

## Not covered
Server build, Debit accounts, other date formats and delimiters, several files at once, and recurring-transaction analysis.
