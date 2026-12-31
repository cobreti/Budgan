# Test plan: recurring transactions with changing reference codes

## Objective
A recurring bill whose description carries a new reference code each time, such as `LinkedIn*P1207034394 Mountain ViewCA` then `LinkedIn*P3008068257 Mountain ViewCA`, is detected as **one** recurring item. Different bills that look alike stay separate.

## Environment
- PWA dev build: `cd web && npm run serve:pwa`, then http://localhost:4230/en
- A fresh browser profile, or site data cleared for localhost:4230. The PWA keeps data in the browser, so **clearing it deletes any accounts already there**.
- English locale.

## Test data
- [`statement-jun-sep-2026.csv`](../test-data/recurring-transactions-changing-reference-codes/statement-jun-sep-2026.csv): 41 transactions, 2026-06-02 to 2026-09-26.
- [`statement-oct-2026.csv`](../test-data/recurring-transactions-changing-reference-codes/statement-oct-2026.csv): 10 transactions, 2026-10-02 to 2026-10-26.

Both are credit card statements with one card number, a preamble line, a blank line, then the header `Item No,Card No,Transaction Date,Statement Date,Transaction Amount,Description`. Every row is a purchase, so every amount is shown negative and in red.

### Recurring series
| Series | Day | CSV amounts, Jun to Oct | Jun | Jul | Aug | Sep | Oct | What it checks |
|---|---|---|---|---|---|---|---|---|
| A `LinkedIn*… Mountain ViewCA` | 3 | 45.99 each | `P1207034394` | `P3008068257` | `P3024671076` | `P3042997891` | `P3061185420` | The reported case |
| B `CLOUDNEST*… Seattle WA` | 8 | 12.49, 12.49, 12.99, 12.99, 12.99 | `K7Q2M9` | `R4T8W1` | `Z3N6H5` | `B9D2F7` | `M5X8C4` | A small price change stays one series |
| C `LinkedIn*… Mountain ViewCA` | 17 | 119.99 each | `P2105583917` | `P2290417736` | `P2417760258` | `P2638904471` | `P2751129063` | A second bill from the same merchant stays separate |
| D `DESIGNHUB*… Mountain ViewCA` | 22 | 45.99 each | `P4410927365` | `P4586213049` | `P4702358816` | `P4893071524` | `P5019846237` | Same amount and city, other merchant, stays separate |

### Rows that must not be recurring
- One `LinkedIn*P1890276543 Mountain ViewCA` of 250.00 on 2026-06-12.
- 6 purchases per month, without `*`, each with a description used only once.

| Month | Rows | Sum of CSV amounts |
|---|---|---|
| 2026-06 | 11 | 755.79 |
| 2026-07 | 10 | 543.59 |
| 2026-08 | 10 | 665.46 |
| 2026-09 | 10 | 735.58 |
| **June to September** | **41** | **2 700.42** |
| 2026-10 | 10 | 567.98 |
| **All** | **51** | **3 268.40** |

## Steps

### 1. Create the credit card account
1. On the home page, in the **Accounts** card, click **New Account**.
2. Enter the name `Reference Codes Test` and select account type **Credit**.
3. Under **Columns mapping**, click **Choose CSV file** and pick `statement-jun-sep-2026.csv`.
4. Map the columns:

| Field | Column to select |
|---|---|
| Card number column | card_no |
| Date inscription column | transaction_date |
| Amount column | transaction_amount |
| Description column | description |

5. Check that **Common format** is `YYYYMMDD`, then click **Create**.

**Expected:** no validation error; the home page lists `Reference Codes Test`.

### 2. Import June to September
1. Open `Reference Codes Test`, then click **Import File**.
2. Click **Choose CSV files**, pick `statement-jun-sep-2026.csv`, then click **Import**.

**Expected:** no error and no "duplicate transaction(s) skipped" warning. On the **Transactions** tab with **All** selected, the pager reads `Page 1 of 2`, with 25 rows on page 1 and 16 on page 2.

### 3. Check that the original descriptions are kept
On the **Transactions** tab with **All** selected, go to page 1 and run this in the browser console. It walks all pages and returns the rows containing `*`.

```js
const out = [];
while (true) {
  document.querySelectorAll('.transaction-table__table tr.mat-mdc-row').forEach((tr) => {
    const [, date, description, amount] = [...tr.cells].map((c) => c.textContent.trim());
    if (description.includes('*')) out.push(`${date} | ${description} | ${amount}`);
  });
  const next = document.querySelector('[data-testid="next-page-button"]');
  if (next.disabled) break;
  next.click();
  await new Promise((resolve) => setTimeout(resolve, 500));
}
JSON.stringify(out.sort());
```

**Expected:** 17 rows: the 16 June to September rows of series A to D, and the 250.00 one-off. Each shows its own reference code exactly as in the [series table](#recurring-series). No description is rewritten with a spaced ` * `.

### 4. Detect the recurring transactions
1. On the account page, click **Analyze**, then the **Analyze** button on the page.

**Expected:** exactly these 4 candidates, in any order:

| Series | Description | # | Avg. Amount | Period (days) | First occurrence | Last occurrence |
|---|---|---|---|---|---|---|
| A | `LinkedIn * Mountain ViewCA` | 4 | -45.99 | 31 | 2026-06-03 | 2026-09-03 |
| B | `CLOUDNEST * Seattle WA` | 4 | -12.74 | 31 | 2026-06-08 | 2026-09-08 |
| C | `LinkedIn * Mountain ViewCA` | 4 | -119.99 | 31 | 2026-06-17 | 2026-09-17 |
| D | `DESIGNHUB * Mountain ViewCA` | 4 | -45.99 | 31 | 2026-06-22 | 2026-09-22 |

The app replaces the reference code with `*`. A and C have the same description and are told apart by their amount. Any of these is a failure:
- a candidate whose description still contains a reference code;
- a series split into several rows;
- A and C merged, or A and D merged;
- the 250.00 one-off counted in A or C (a count of 5, or a different average).

Take a screenshot of the candidates.

### 5. Save the recurring transactions
1. Check the boxes of all 4 candidates, then click **Apply**.
2. Open the **Transactions** tab and select **Recurring**.

**Expected:** the 4 rows of step 4, with the same descriptions, counts, amounts and dates, and no other row. All amounts are in red, `rgb(239, 68, 68)`. Take a screenshot.

### 6. Import a new month with new codes
1. Click **Import File**, choose `statement-oct-2026.csv`, then click **Import**.
2. On the **Transactions** tab with **All** selected, read the pager.
3. Click **Analyze**, then the **Analyze** button on the page.

**Expected:** no error or duplicate warning, and `Page 1 of 3`. The analysis returns the same 4 candidates, all still checked, and no new one:

| Series | Description | # | Avg. Amount | Period (days) | First occurrence | Last occurrence |
|---|---|---|---|---|---|---|
| A | `LinkedIn * Mountain ViewCA` | 5 | -45.99 | 30.5 | 2026-06-03 | 2026-10-03 |
| B | `CLOUDNEST * Seattle WA` | 5 | -12.79 | 30.5 | 2026-06-08 | 2026-10-08 |
| C | `LinkedIn * Mountain ViewCA` | 5 | -119.99 | 30.5 | 2026-06-17 | 2026-10-17 |
| D | `DESIGNHUB * Mountain ViewCA` | 5 | -45.99 | 30.5 | 2026-06-22 | 2026-10-22 |

**Apply** is disabled here because the set of checked boxes is unchanged. Do not count this as a failure of this plan.

## Pass criteria
All expected results of steps 1 to 6 are met.

## Not covered
- **Larger price changes.** Grouping also depends on the amount falling in the same range, so a bigger increase can split one bill into two series, for example 45.99 then 47.99.
- **A code at the very end** (`MERCHANT*CODE` with nothing after it). The code is not removed, so these rows would not group.
- **The Recurring list after a new import.** It keeps the counts and dates saved by the last **Apply**, which is why step 6 checks the analysis results only.
- Server build, Debit accounts, graphs, and codes that are not introduced by `*`.
