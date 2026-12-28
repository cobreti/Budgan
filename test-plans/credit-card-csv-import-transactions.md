# Test plan: credit card CSV transaction import

## Objective
Every transaction in a credit card CSV statement is imported into a credit card account. The transactions list and the recurring transactions list show the right content, with expenses in red and income in green.

## Environment
- PWA dev build: `cd web && npm run serve:pwa`, then http://localhost:4230/en
- A fresh browser profile, or site data cleared for localhost:4230. The PWA keeps data in the browser, so **clearing it deletes any accounts already there**.
- English locale.

## Test data
[`test-data/credit-card-csv-import-transactions/statement-jun-sep-2026.csv`](../test-data/credit-card-csv-import-transactions/statement-jun-sep-2026.csv)

- A credit card statement: 120 transactions, 2026-06-01 to 2026-09-30, one card number.
- Preamble line, blank line, then the header `Item No,Card No,Transaction Date,Statement Date,Transaction Amount,Description`.
- 8 monthly recurring series (32 transactions): 6 expense series and 2 income series. The other 88 rows are purchases.
- No two rows share date, amount and description, so none may be skipped as a duplicate.

| Month | Rows | Sum of CSV amounts | Sum of displayed amounts |
|---|---|---|---|
| 2026-06 | 30 | 1 936.59 | -1 936.59 |
| 2026-07 | 30 | 2 203.15 | -2 203.15 |
| 2026-08 | 30 | 1 842.69 | -1 842.69 |
| 2026-09 | 30 | 1 753.03 | -1 753.03 |
| **Total** | **120** | **7 735.46** | **-7 735.46** |

## Credit card rules
- The account is of type **Credit**. In the CSV, a purchase is positive, and a card payment or cashback credit is negative. Each displayed amount is the CSV amount **with its sign flipped**: a purchase of `165.15` shows as `-165.15`, a payment of `-2300.00` shows as `2 300.00`.
- **Expenses** (purchases, 112 rows) show as negative amounts in **red**: `rgb(239, 68, 68)`.
- **Income** (card payments and cashback credits, 8 rows) shows as positive amounts in **green**: `rgb(16, 185, 129)` in the light theme, `rgb(34, 197, 94)` in the dark theme.
- Amounts show 2 decimals, with a space as thousands separator.
- CSV dates `YYYYMMDD` show as `YYYY-MM-DD`.
- The card number shows exactly as in the file, single quotes included.

## Steps

### 1. Create the credit card account
1. On the home page, in the **Accounts** card, click **New Account**.
2. Enter the name `Credit Card Import Test` and select account type **Credit**.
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

**Expected:** no validation error; the home page lists `Credit Card Import Test`.

### 2. Import the file
1. Open `Credit Card Import Test`, then click **Import File**.
2. Click **Choose CSV files**, pick the test data file, then click **Import**.

**Expected:** no error and no "duplicate transaction(s) skipped" warning; the app returns to the account page.

### 3. Check the count
1. Open the **Transactions** tab with **All** selected.
2. Read the pager, then go to the last page.

**Expected:** `Page 1 of 5`; pages 1 to 4 hold 25 rows, page 5 holds 20, for 120 in total. The default order is newest first.

### 4. Check the content and colours of the transactions list
1. Go back to page 1.
2. Run this in the browser console. It walks all pages and copies the rows to the clipboard. (From an automation tool without `copy`, return `JSON.stringify(out)` instead.)

```js
const out = [];
while (true) {
  document.querySelectorAll('.transaction-table__table tr.mat-mdc-row').forEach((tr) => {
    const [card, date, description, amount] = [...tr.cells].map((c) => c.textContent.trim());
    const color = getComputedStyle(tr.cells[3]).color;
    out.push({ card, date, description, amount, color });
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
lines = open('test-data/credit-card-csv-import-transactions/statement-jun-sep-2026.csv').read().splitlines()[2:]
def money(a): return f'{-float(a):,.2f}'.replace(',', ' ')
expected = Counter((r['Card No'], f"{r['Transaction Date'][:4]}-{r['Transaction Date'][4:6]}-{r['Transaction Date'][6:]}",
                    r['Description'], money(r['Transaction Amount'])) for r in csv.DictReader(lines))
table = json.load(open(sys.argv[1]))
actual = Counter((r['card'], r['date'], r['description'], r['amount']) for r in table)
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

**Expected:** `expected 120 actual 120`, `missing []`, `extra []`, `expenses 112 not red []`, `income 8 not green []`. Also look at page 1 and take a screenshot showing both a red expense and a green payment (sort by **Amount**, largest first, to bring the payments to the top).

### 5. Check the recurring series in the transactions list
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
| 8 | `CARD REWARDS CASHBACK CREDIT` | 25.00 | 2026-06-28, 2026-07-28, 2026-08-28, 2026-09-28 |

**Expected:** each series has exactly 4 rows with these dates, descriptions and amounts.

### 6. Check the balance
1. Sort by **Date**, newest first.
2. Read the **Balance** of the top row on page 1.

**Expected:** `-7 735.46` (no balance snapshot is set, so the balance starts at 0).

### 7. Detect the recurring transactions
1. On the account page, click **Analyze**, then the **Analyze** button on the page.
2. In the results, check the boxes of the 8 series below, and only those. The analysis returns 9 candidates; leave the one not listed below unchecked.
3. Click **Apply**.

| Description | # | Avg. Amount | Period (days) | First occurrence | Last occurrence |
|---|---|---|---|---|---|
| `MAPLEVIEW APARTMENTS RENT` | 4 | -1 450.00 | 31 | 2026-06-01 | 2026-09-01 |
| `FIBERLINK INTERNET MONTREAL QC` | 4 | -79.95 | 31 | 2026-06-05 | 2026-09-05 |
| `NORTHCELL MOBILE BILL` | 4 | -62.10 | 31 | 2026-06-09 | 2026-09-09 |
| `IRONWORKS FITNESS LAVAL QC` | 4 | -34.50 | 31 | 2026-06-12 | 2026-09-12 |
| `STREAMBOX  * MONTREAL QC` | 4 | -16.99 | 31 | 2026-06-15 | 2026-09-15 |
| `SHIELDLINE INSURANCE PREMIUM` | 4 | -118.40 | 31 | 2026-06-20 | 2026-09-20 |
| `PAYMENT RECEIVED - THANK YOU` | 4 | 2 300.00 | 31 | 2026-06-25 | 2026-09-25 |
| `CARD REWARDS CASHBACK CREDIT` | 4 | 25.00 | 31 | 2026-06-28 | 2026-09-28 |

**Expected:** all 8 series are offered with these values, and the app returns to the account page.

`STREAMBOX  * MONTREAL QC` is one series: the app replaces the monthly code with `*`.

### 8. Check the content of the recurring transactions list
Open the **Transactions** tab and select **Recurring**.

**Recurring expenses (6)**

| Description | First occurrence | Last occurrence | # | Avg. Amount | Colour |
|---|---|---|---|---|---|
| `MAPLEVIEW APARTMENTS RENT` | 2026-06-01 | 2026-09-01 | 4 | -1 450.00 | red |
| `FIBERLINK INTERNET MONTREAL QC` | 2026-06-05 | 2026-09-05 | 4 | -79.95 | red |
| `NORTHCELL MOBILE BILL` | 2026-06-09 | 2026-09-09 | 4 | -62.10 | red |
| `IRONWORKS FITNESS LAVAL QC` | 2026-06-12 | 2026-09-12 | 4 | -34.50 | red |
| `STREAMBOX  * MONTREAL QC` | 2026-06-15 | 2026-09-15 | 4 | -16.99 | red |
| `SHIELDLINE INSURANCE PREMIUM` | 2026-06-20 | 2026-09-20 | 4 | -118.40 | red |

**Recurring income (2)**

| Description | First occurrence | Last occurrence | # | Avg. Amount | Colour |
|---|---|---|---|---|---|
| `PAYMENT RECEIVED - THANK YOU` | 2026-06-25 | 2026-09-25 | 4 | 2 300.00 | green |
| `CARD REWARDS CASHBACK CREDIT` | 2026-06-28 | 2026-09-28 | 4 | 25.00 | green |

**Expected:** exactly these 8 rows, with no other row: 6 expenses (negative amounts) and 2 income (positive amounts). A list with only expenses or only income is a failure. Row order does not matter.

### 9. Check the colours of the recurring transactions list
On the same view, run:

```js
[...document.querySelectorAll('app-account-recurring-transactions-table tr.mat-mdc-row')].map((tr) =>
  [tr.cells[0].textContent.trim(), tr.cells[4].textContent.trim(), getComputedStyle(tr.cells[4]).color]);
```

**Expected:** 8 entries. The 6 expense series are red, and the 2 income series (`PAYMENT RECEIVED - THANK YOU` and `CARD REWARDS CASHBACK CREDIT`) are green, with the colour values listed under [Credit card rules](#credit-card-rules). Take a screenshot showing both red and green rows.

### 10. Import the same file again
Repeat step 2, then return to the **Transactions** tab with **All** selected.

**Expected:** "This file has already been imported to this account."; still 5 pages and 120 transactions.

**Then import a renamed copy**, so that every row is a duplicate:

1. Copy the test data file to `statement-jun-sep-2026-copy.csv` in a folder outside the repository.
2. Click **Import File**, choose the copy, then click **Import**.

**Expected:** 120 rows are listed as skipped duplicates. Their amounts show 2 decimals and a space as thousands separator, never a comma (for example `2 300.00` and `-1 450.00`). Back on the **Transactions** tab, there are still 5 pages and 120 transactions.

### 11. Check the totals on the Graphs tab
1. Open the **Graphs** tab and keep the default month range, June to September 2026.
2. Read the totals under the pie chart.

**Expected:** total income `9 300.00`, total expenses `17 035.46`, balance `-7 735.46`.

## Pass criteria
All expected results of steps 1 to 11 are met. Any missing, extra or altered row, in either list, is a failure. So is an expense not shown in red or income not shown in green.

## Not covered
Server build, Debit accounts, other date formats and delimiters, several files at once, and the graphs apart from the pie chart totals.
