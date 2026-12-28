# Test plan: debit account CSV transaction import

## Objective
Every transaction in a debit account CSV statement is imported into a debit account. The transactions list and the recurring transactions list show the right content, with expenses in red and income in green.

## Environment
- PWA dev build: `cd web && npm run serve:pwa`, then http://localhost:4230/en
- English locale.
- No account named `Debit Account Import Test` exists. Other accounts can stay.

## Test data
[`test-data/debit-account-csv-import-transactions/statement-jun-sep-2026.csv`](../test-data/debit-account-csv-import-transactions/statement-jun-sep-2026.csv)

- A debit account statement: 120 transactions, 2026-06-01 to 2026-09-30, one account number.
- Preamble line, blank line, then the header `Account Number,Transaction Date,Description,Amount`.
- 9 recurring series (41 transactions): 7 monthly expense series and 2 income series (payroll every two weeks, family benefit monthly). The other 79 rows are one-off transactions.
- No two rows share date, amount and description, so none may be skipped as a duplicate.

| Month | Rows | Expenses | Income | Net |
|---|---|---|---|---|
| 2026-06 | 30 | -3 630.79 | 4 938.53 | 1 307.74 |
| 2026-07 | 30 | -3 793.86 | 7 148.03 | 3 354.17 |
| 2026-08 | 30 | -3 816.24 | 4 988.05 | 1 171.81 |
| 2026-09 | 30 | -3 574.51 | 4 985.72 | 1 411.21 |
| **Total** | **120** | **-14 815.40** | **22 060.33** | **7 244.93** |

## Debit account rules
- The account is of type **Debit**. Each displayed amount is the CSV amount, **with the same sign**.
- **Expenses** (negative amounts, 103 rows) show in **red**: `rgb(239, 68, 68)`.
- **Income** (positive amounts, 17 rows) shows in **green**: `rgb(16, 185, 129)` in the light theme, `rgb(34, 197, 94)` in the dark theme.
- Amounts show 2 decimals. The thousands separator is a space.
- Dates show as `YYYY-MM-DD`, as in the file.
- The account number appears in the **Card Number** column.

## Steps

### 1. Create the debit account
1. On the home page, in the **Accounts** card, click **New Account**.
2. Enter the name `Debit Account Import Test` and select account type **Debit**.
3. Under **Columns mapping**, click **Choose CSV file** and pick the test data file.
4. Map the columns:

| Field | Column to select | Expected example |
|---|---|---|
| Card number column | account_number | `815-30517-0048213` |
| Date inscription column | transaction_date | `2026-06-01` |
| Amount column | amount | `-1685.40` |
| Description column | description | `MORTGAGE PAYMENT MAPLE CREDIT UNION` |

5. Check that **Common format** is `YYYY-MM-DD` and **Preview** shows `2026-06-01`.
6. Click **Create**.

**Expected:** no validation error; the home page lists `Debit Account Import Test`.

### 2. Import the file
1. Open `Debit Account Import Test`, then click **Import File**.
2. Click **Choose CSV files**, pick the test data file, then click **Import**.

**Expected:** no error and no "duplicate transaction(s) skipped" warning; the app returns to the account page.

### 3. Check the count
1. Open the **Transactions** tab with **All** selected.
2. Read the pager, then go through to the last page.

**Expected:** `Page 1 of 5`; pages 1 to 4 hold 25 rows, page 5 holds 20, for 120 in total. The default order is newest first.

### 4. Check the content and colours of the transactions list
1. Go back to page 1.
2. Run this in the browser console. It walks all pages and copies the rows to the clipboard. (From an automation tool without `copy`, return `JSON.stringify(out)` instead.)

```js
const out = [];
while (true) {
  document.querySelectorAll('.transaction-table__table tr.mat-mdc-row').forEach((tr) => {
    const [account, date, description, amount] = [...tr.cells].map((c) => c.textContent.trim());
    const color = getComputedStyle(tr.cells[3]).color;
    out.push({ account, date, description, amount, color });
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
lines = open('test-data/debit-account-csv-import-transactions/statement-jun-sep-2026.csv').read().splitlines()[2:]
def money(a): return f'{float(a):,.2f}'.replace(',', ' ')
expected = Counter((r['Account Number'], r['Transaction Date'], r['Description'], money(r['Amount']))
                   for r in csv.DictReader(lines))
table = json.load(open(sys.argv[1]))
actual = Counter((r['account'], r['date'], r['description'], r['amount']) for r in table)
print('expected', sum(expected.values()), 'actual', sum(actual.values()))
print('missing', list((expected - actual).elements()))
print('extra', list((actual - expected).elements()))
red, green = {'rgb(239, 68, 68)'}, {'rgb(16, 185, 129)', 'rgb(34, 197, 94)'}
expenses = [r for r in table if r['amount'].startswith('-')]
income = [r for r in table if not r['amount'].startswith('-')]
print('expenses', len(expenses), 'not red', [r for r in expenses if r['color'] not in red])
print('income', len(income), 'not green', [r for r in income if r['color'] not in green])
PY
```

**Expected:** `expected 120 actual 120`, `missing []`, `extra []`, `expenses 103 not red []`, `income 17 not green []`.

4. Sort by **Amount**, largest first, and take a screenshot showing green income. Sort smallest first and take one showing red expenses.

### 5. Check the recurring series in the transactions list
Click the **Description** column header to sort, then find each series below (use the pager).

| # | Displayed description | Displayed amount | Rows | Dates |
|---|---|---|---|---|
| 1 | `PAYROLL DEPOSIT NORTHWIND LOGISTICS` | 2 145.80 | 9 | 2026-06-05, 2026-06-19, 2026-07-03, 2026-07-17, 2026-07-31, 2026-08-14, 2026-08-28, 2026-09-11, 2026-09-25 |
| 2 | `FAMILY BENEFIT DEPOSIT` | 512.75 | 4 | 2026-06-20, 2026-07-20, 2026-08-20, 2026-09-20 |
| 3 | `MORTGAGE PAYMENT MAPLE CREDIT UNION` | -1 685.40 | 4 | 2026-06-01, 2026-07-01, 2026-08-01, 2026-09-01 |
| 4 | `FIBERLINK INTERNET BILL PAYMENT` | -79.95 | 4 | 2026-06-05, 2026-07-05, 2026-08-05, 2026-09-05 |
| 5 | `HYDRO ELECTRIC BILL PAYMENT` | -112.30 | 4 | 2026-06-08, 2026-07-08, 2026-08-08, 2026-09-08 |
| 6 | `NORTHCELL MOBILE BILL PAYMENT` | -62.10 | 4 | 2026-06-09, 2026-07-09, 2026-08-09, 2026-09-09 |
| 7 | Varies by month (see Dates) | -16.99 | 4 | 2026-06-12 `STREAMBOX *A1X9 MONTREAL QC`<br>2026-07-12 `STREAMBOX *B7K2 MONTREAL QC`<br>2026-08-12 `STREAMBOX *C3M5 MONTREAL QC`<br>2026-09-12 `STREAMBOX *D8P4 MONTREAL QC` |
| 8 | `SHIELDLINE INSURANCE PREMIUM` | -118.40 | 4 | 2026-06-15, 2026-07-15, 2026-08-15, 2026-09-15 |
| 9 | `AUTO LOAN PAYMENT` | -389.25 | 4 | 2026-06-27, 2026-07-27, 2026-08-27, 2026-09-27 |

**Expected:** each series has exactly these rows, dates, descriptions and amounts.

### 6. Check the balance
1. Sort by **Date**, newest first.
2. Read the **Balance** of the top row on page 1.

**Expected:** `7 244.93` (no balance snapshot is set, so the balance starts at 0).

### 7. Detect the recurring transactions
1. On the account page, click **Analyze**, then the **Analyze** button on the page.
2. In the results, check the boxes of the 9 series below, and only those. The analysis returns 12 candidates. Leave these unchecked: `POS PURCHASE PETRO NORD` (2 occurrences, -32.05), `POS PURCHASE SUSHI KAWA` (2 occurrences, -30.81), `POS PURCHASE NOODLE BAR` (2 occurrences, -6.79).
3. Click **Apply**.

| Description | # | Avg. Amount | Period (days) | First occurrence | Last occurrence |
|---|---|---|---|---|---|
| `PAYROLL DEPOSIT NORTHWIND LOGISTICS` | 9 | 2 145.80 | 14 | 2026-06-05 | 2026-09-25 |
| `FAMILY BENEFIT DEPOSIT` | 4 | 512.75 | 31 | 2026-06-20 | 2026-09-20 |
| `MORTGAGE PAYMENT MAPLE CREDIT UNION` | 4 | -1 685.40 | 31 | 2026-06-01 | 2026-09-01 |
| `FIBERLINK INTERNET BILL PAYMENT` | 4 | -79.95 | 31 | 2026-06-05 | 2026-09-05 |
| `HYDRO ELECTRIC BILL PAYMENT` | 4 | -112.30 | 31 | 2026-06-08 | 2026-09-08 |
| `NORTHCELL MOBILE BILL PAYMENT` | 4 | -62.10 | 31 | 2026-06-09 | 2026-09-09 |
| `STREAMBOX  * MONTREAL QC` | 4 | -16.99 | 31 | 2026-06-12 | 2026-09-12 |
| `SHIELDLINE INSURANCE PREMIUM` | 4 | -118.40 | 31 | 2026-06-15 | 2026-09-15 |
| `AUTO LOAN PAYMENT` | 4 | -389.25 | 31 | 2026-06-27 | 2026-09-27 |

**Expected:** all 9 series are offered with these values, and the app returns to the account page.

`STREAMBOX  * MONTREAL QC` is one series: the app replaces the monthly code with `*`.

### 8. Check the content of the recurring transactions list
Open the **Transactions** tab and select **Recurring**.

**Recurring expenses (7)**

| Description | First occurrence | Last occurrence | # | Avg. Amount | Colour |
|---|---|---|---|---|---|
| `MORTGAGE PAYMENT MAPLE CREDIT UNION` | 2026-06-01 | 2026-09-01 | 4 | -1 685.40 | red |
| `FIBERLINK INTERNET BILL PAYMENT` | 2026-06-05 | 2026-09-05 | 4 | -79.95 | red |
| `HYDRO ELECTRIC BILL PAYMENT` | 2026-06-08 | 2026-09-08 | 4 | -112.30 | red |
| `NORTHCELL MOBILE BILL PAYMENT` | 2026-06-09 | 2026-09-09 | 4 | -62.10 | red |
| `STREAMBOX  * MONTREAL QC` | 2026-06-12 | 2026-09-12 | 4 | -16.99 | red |
| `SHIELDLINE INSURANCE PREMIUM` | 2026-06-15 | 2026-09-15 | 4 | -118.40 | red |
| `AUTO LOAN PAYMENT` | 2026-06-27 | 2026-09-27 | 4 | -389.25 | red |

**Recurring income (2)**

| Description | First occurrence | Last occurrence | # | Avg. Amount | Colour |
|---|---|---|---|---|---|
| `PAYROLL DEPOSIT NORTHWIND LOGISTICS` | 2026-06-05 | 2026-09-25 | 9 | 2 145.80 | green |
| `FAMILY BENEFIT DEPOSIT` | 2026-06-20 | 2026-09-20 | 4 | 512.75 | green |

**Expected:** exactly these 9 rows, with no other row: 7 expenses and 2 income. A list with only expenses or only income is a failure. Row order does not matter.

### 9. Check the colours of the recurring transactions list
On the same view, run:

```js
[...document.querySelectorAll('app-account-recurring-transactions-table tr.mat-mdc-row')].map((tr) =>
  [tr.cells[0].textContent.trim(), tr.cells[4].textContent.trim(), getComputedStyle(tr.cells[4]).color]);
```

**Expected:** 9 entries. The 7 expense series are red, and `PAYROLL DEPOSIT NORTHWIND LOGISTICS` and `FAMILY BENEFIT DEPOSIT` are green, with the colour values listed under [Debit account rules](#debit-account-rules). Take a screenshot showing both red and green rows.

### 10. Import the same file again
1. Click **Import File**, choose the same file, then click **Import**.
2. Return to the **Transactions** tab with **All** selected.

**Expected:** after clicking **Import**, "This file has already been imported to this account."; still 5 pages and 120 transactions.

**Then import a renamed copy**, so that every row is a duplicate:

1. Copy the test data file to `statement-jun-sep-2026-copy.csv` in a folder outside the repository.
2. Click **Import File**, choose the copy, then click **Import**.

**Expected:** 120 rows are listed as skipped duplicates. Their amounts show 2 decimals and a space as thousands separator, never a comma (for example `2 145.80` and `-1 685.40`). Back on the **Transactions** tab, there are still 5 pages and 120 transactions.

### 11. Check the totals on the Graphs tab
1. Open the **Graphs** tab and keep the default month range, June to September 2026.
2. Read the totals under the pie chart.

**Expected:** total income `22 060.33`, total expenses `14 815.40`, balance `7 244.93`.

### 12. Clean up
Once the results are recorded and reviewed, open `Debit Account Import Test`, click **Delete** and confirm.

**Expected:** the home page no longer lists the account. Other accounts are untouched.

## Pass criteria
All expected results of steps 1 to 12 are met. Any missing, extra or altered row, in either list, is a failure. So is an expense not shown in red or income not shown in green.

## Not covered
Server build, Credit accounts, balance snapshots, other date formats and delimiters, several files at once, and the graphs apart from the pie chart totals.
