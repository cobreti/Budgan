---
name: execute-test-plan
description: A skill that executes a test plan for a given section of a software project.
---

Start the `execute-test-plan` agent and let it do the work in its own context. In its prompt, give it the test plan to execute and any override the user stated, such as keeping the created data.

Requested: $ARGUMENTS

Do not run the test yourself or read the project code for it. When the agent finishes, relay its summary and the report path to the user.
