---
name: execute-test-plan
description: A skill that executes a test plan for a given section of a software project.
---

Execute the indicated test plan without looking at the project code. Build a markdown document that contains the results of the test plan execution. The document should be located under the test-results folder.

Include detailed information about what was tested, the expected results, the actual results, and any discrepancies or issues encountered during testing.

If testing requires any UI interactions, use the canary MCP server to interact with the UI on localhost:4230 only. Do not interact with any other servers or environments.

Add screenshots of the elements being tested to the markdown document. Use the following format for screenshots:

```
![Screenshot of <element description>](<path to screenshot>)
```

Test result should be in a subfolder under test--results named after the test plan with a timestamp in the format YYYYMMDD-HHMMSS. The timestamp should be based on the time the test was executed. Screenshots should be placed in a subfolder named screenshots under the test-results subfolder for the test plan.

All added or created data within the application should be cleaned when the test execution terminates unless stated otherwise by the user at the beginning of the test plan execution.

Test execution should be performed as a black box without looking at the code or implementation details of the application. The test execution should be based solely on the requirements and specifications provided in the test plan.

Add a table at the beginning of the document listing all tests performed, their expected results, actual results, and status (pass/fail). Link each test in the table to the corresponding section in the document that contains detailed information about that test.
