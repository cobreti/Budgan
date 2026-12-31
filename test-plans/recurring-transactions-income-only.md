# Test plan: recurring income with no expenses

## Objective
With recurring **income** and no expenses at all, the **Recurring Transactions** pie charts show `No recurring transactions for this period.` in the **Expenses** view, and the right series, rows and totals in the **Income** view.

## Environment
- PWA dev build: `cd web && npm run serve:pwa`, then http://localhost:4230/en
- English locale.
- **No account exists.** The home page graph adds up all accounts, so an expense in another account would hide the message. Use a fresh browser profile, or site data cleared for localhost:4230 (clearing it deletes any accounts already there).

## Test data
[`statement-jun-sep-2026.csv`](../test-data/recurring-transactions-income-only/statement-jun-sep-2026.csv): 34 transactions, 2026-06-02 to 2026-09-28.

A debit account statement with one account number, a preamble line, a blank line, then the header `Account Number,Transaction Date,Description,Amount`. **Every amount is positive**, so every amount is shown unchanged and in green: `rgb(16, 185, 129)` in the light theme, `rgb(34, 197, 94)` in the dark theme.

### Recurring series
| Series | Dates | Amounts, Jun to Sep | Rows | Sum | What it checks |
|---|---|---|---|---|---|
| A `NORTHPAY*… Toronto ON` | day 3 | 850.00 each | 4 | 3 400.00 | A new reference code each month |
| B `CLOUDMARKET*… Seattle WA` | day 8 | 196.40, 196.40, 199.20, 199.20 | 4 | 791.20 | A small amount change stays one series |
| C `NORTHPAY*… Toronto ON` | day 17 | 2 400.00 each | 4 | 9 600.00 | A second series from the same payer stays separate |
| D `PAYROLL DEPOSIT HARBOURSIDE CLINIC` | every 14 days from 06-05 | 1 650.00 each | 9 | 14 850.00 | A series without a code |

### Rows that must not be recurring
- One `NORTHPAY*R1999504 Toronto ON` of 3 200.00 on 2026-06-12.
- 12 one-off deposits, 3 per month, 1 200.00 in total.

The 34 rows add up to **33 041.20**.

## Steps

### 1. Create the debit account
1. On the home page, in the **Accounts** card, click **New Account**.
2. Enter the name `Income Only Test` and select account type **Debit**.
3. Under **Columns mapping**, click **Choose CSV file** and pick the test data file.
4. Map the columns:

| Field | Column to select |
|---|---|
| Card number column | account_number |
| Date inscription column | transaction_date |
| Amount column | amount |
| Description column | description |

5. Check that **Common format** is `YYYY-MM-DD`, then click **Create**.

**Expected:** no validation error; the home page lists `Income Only Test`.

### 2. Import the file
1. Open `Income Only Test`, then click **Import File**.
2. Click **Choose CSV files**, pick the test data file, then click **Import**.

**Expected:** no error and no "duplicate transaction(s) skipped" warning. On the **Transactions** tab with **All** selected, the pager reads `Page 1 of 2`, with 25 rows on page 1 and 9 on page 2. Every amount is positive and green.

### 3. Detect and save the recurring transactions
1. On the account page, click **Analyze**, then the **Analyze** button on the page.

**Expected:** exactly these 4 candidates, in any order:

| Series | Description | # | Avg. Amount | Period (days) | First occurrence | Last occurrence |
|---|---|---|---|---|---|---|
| A | `NORTHPAY * Toronto ON` | 4 | 850.00 | 31 | 2026-06-03 | 2026-09-03 |
| B | `CLOUDMARKET * Seattle WA` | 4 | 197.80 | 31 | 2026-06-08 | 2026-09-08 |
| C | `NORTHPAY * Toronto ON` | 4 | 2 400.00 | 31 | 2026-06-17 | 2026-09-17 |
| D | `PAYROLL DEPOSIT HARBOURSIDE CLINIC` | 9 | 1 650.00 | 14 | 2026-06-05 | 2026-09-25 |

2. Check the boxes of all 4 candidates, then click **Apply**.
3. Open the **Transactions** tab and select **Recurring**.

**Expected:** the same 4 rows and no other, all amounts green. Take a screenshot.

### 4. Check the account graph
The legend is drawn on the chart canvas: read it from a screenshot and click its entries by position. The totals under the chart are text (`data-testid="recurring-pie-chart-total"`). Clicking a legend entry opens a table under the chart, titled with the entry's name.

1. Open the account's **Graphs** tab. In the **Recurring Transactions** panel, keep the default months and **View** on **Expenses**. Take a screenshot.

**Expected:** `No recurring transactions for this period.`, with no pie and no legend. Under it: total incomes `33 041.20`, total expenses `0.00`, balance `33 041.20`.

2. Set **View** to **Income**. Take a screenshot, then click each legend entry in turn and read its table.

**Expected:** the message is gone, the totals are unchanged, and the legend lists these entries, in this order:

| Legend entry | Table rows | Sum of the table's amounts |
|---|---|---|
| `PAYROLL DEPOSIT HARBOURSIDE CLINIC` | 9 | 14 850.00 |
| `NORTHPAY * Toronto ON` | 8 | 13 000.00 |
| `other` | 13 | 4 400.00 |
| `CLOUDMARKET * Seattle WA` | 4 | 791.20 |

- `NORTHPAY * Toronto ON` combines series A and C: 4 rows of 850.00 and 4 rows of 2 400.00, each with its own reference code, and not the 3 200.00 one-off.
- `other` holds the 3 200.00 one-off and no row of series A to D.

3. Keeping a legend table open, set **View** back to **Expenses**.

**Expected:** the table closes, and the message and totals of step 4.1 are shown again.

### 5. Check the home page graph
1. Go to http://localhost:4230/en/accounts/overview and open the **Graphs** tab. Keep the default months and **View** on **Expenses**. Take a screenshot.

**Expected:** `No recurring transactions for this period.`, with no pie and no legend. Under it: total incomes `28 641.20`, total expenses `0.00`, balance `28 641.20`.

2. Set **View** to **Income**. Take a screenshot, then click the `NORTHPAY * Toronto ON` entry.

**Expected:** the legend lists `PAYROLL DEPOSIT HARBOURSIDE CLINIC`, `NORTHPAY * Toronto ON` and `CLOUDMARKET * Seattle WA`, in this order, with no `other` entry. The totals are unchanged, and the NORTHPAY table has 8 rows.

### 6. Clean up
Once the results are recorded, open `Income Only Test`, click **Delete** and confirm.

**Expected:** the home page no longer lists the account.

## Pass criteria
All expected results of steps 1 to 6 are met.

## Not covered
Expenses (see [recurring transactions with changing reference codes](recurring-transactions-changing-reference-codes.md)), month filtering, importing a later month, the balance trend graph, server build and Credit accounts.
