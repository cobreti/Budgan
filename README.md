# BUDGAN

## PWA Version

### Description

This is a budgeting application designed to help users manage their finances effectively. It provides features such as tracking income and expenses.
For now it's very simple but there's plans to have it evolved with more ways to analyze a budget
and even in the future some budget planning.

One of the goal of this application is to keep it simple and AI free: you own and keep your data.
There's no server, data is kept in the browser or in a local file when you save it. You can always clear the browser data content from the app itself.

It's designed as a PWA (Progressive Web App) which means it can be installed on your device and used offline. It also provides a native-like experience with features like push notifications and app shortcuts.

### Security

The main way this application keeps your data secure is by not relying on any server nor
using any AI sending your data in the cloud. All the data is kept locally in the browser or
in a location of your choosing when saving a file.

### How it works

It all starts from you saving your bank statements locally in CSV format.

#### Creating an account and its column mapping

When creating an account, you also define the column mapping (tell the application which column is what) that
this account will use when importing statements. The mapping section is part of the new account page.
The application lets you use your statement csv file (or a demo statement) to help you select the columns.

This is required because each bank have a different csv format. It's also possible within
the same bank to have different format for account and credit cards.

![](./Images/new-account.png)

The new account will appear on the home page in the card named "Accounts".

![](./Images/home-account.png)

#### Importing statements

Importing a statement is done from the account page by selecting "import file".

![](./Images/account-import-file.png)

#### Account information

The application allow you to view the transactions over time. You can also choose which column to order from in ascending or descending order.
It will estimate a balance account value after each transaction. By default this balance starts at 0.

![](./Images/account-transactions.png)

There's also a graph view of the balance over time.\
Red dots represents expenses and green ones incomes.

![](./Images/account-graph.png)

##### Income and Expenses

The application allow to analyze transactions to find recurring ones to help know what are your recurring expenses and incomes.

![](./Images/account-analyze-button.png)

After running the analysis, you get to select which items are really recurring ones.

![](./Images/account-analyze-select-items.png)

Those transactions are visible in the graph for recurring transactions to help visualize using a pie chart.

![](./Images/recurring-transactions-graph.png)

##### Snapshot balance

On the detail tab of the account, it's possible to set a balance snapshot that will be used to calculate the balance for each transaction instead of starting at 0.
This snapshot can be at any point in time. The application will calculate a starting point from the given snapshot.

For example, here we set a snapshot on Jan 1st, 2025 of $10 000.

![](./Images/account-snapshot.png)

The transactions table will adjust accordingly. And the snapshot it represented in a row with black text for the amount.

![](./Images/transactions-with-snapshot.png)

The graph also represent the new data with the snapshot.

![](./Images/graph-with-snapshot.png)

#### Save / Load / Clear

At any time you can save your data using the "Save All" button on the home page.  
You can also load a previous saved file using the "Load All" button.

At any time you can erase all data from the browser by using the "Clear All" button.

![](./Images/home-page-buttons.png)

## Integrated testing in the browser (MCP)

[Claude Code](https://claude.com/claude-code) can test the PWA in a real browser through [Agent360 Browser MCP](https://browsermcp.dev) (`@agent360/browser-mcp`). It follows a written test plan as a black box, without looking at the application code, and reports the results with screenshots.

### Setup

1. Install Node.js and Claude Code.
2. Install [Chrome Canary](https://www.google.com/chrome/canary/) and keep it as an isolated test browser, with no account signed in.
3. In Chrome Canary, install the [Agent360 Browser MCP extension](https://chromewebstore.google.com/detail/agent360-browser-mcp/jdehgalffmffhfhmmhaokfbfnafnmgcl).
4. From the repository folder, register the MCP server:

   ```bash
   claude mcp add canary -- npx @agent360/browser-mcp@latest
   ```

5. Restart Claude Code, then ask it to open a page and take a screenshot to check the connection.

The server is named `canary` because it is used with Chrome Canary, to make sure testing stays in an isolated browser with no account. Keep that name: the [test execution agent](.claude/agents/execute-test-plan.md) only uses the `canary` server.

### Running tests

Start the application:

```bash
cd web
npm run serve:pwa
```

It is served at http://localhost:4230/en. Then, in Claude Code:

| Command | What it does |
|---|---|
| `/build-test-plan <feature>` | Writes a test plan to `test-plans/`, and any files it needs to `test-data/<plan-name>/`. |
| `/execute-test-plan <plan-name>` | Runs a plan in a separate agent with its own context. |

The report and its screenshots are written to `test-results/<plan-name>-<YYYYMMDD-HHMMSS>/`, and `results.md` opens in VS Code (macOS). Data created during the test is removed afterwards, unless you ask to keep it.

### Things to know

- A plan may require a fresh profile or cleared site data. The agent never clears site data itself, so do it in Chrome Canary before the run if needed. This deletes the accounts stored there.
- Run one plan at a time, since runs share the application's data.
- `test-data/` and `test-results/` are ignored by git, so they stay on your machine.
