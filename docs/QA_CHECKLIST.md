# ReleaseGuard QA checklist

Run this checklist on a Jira Cloud development site after `forge deploy` and `forge install`.

## Installation

- [ ] `forge lint` completes without manifest errors.
- [ ] `npm test` passes.
- [ ] `npm run build` completes.
- [ ] `forge deploy` completes.
- [ ] App installs on the intended Jira Cloud site and requested scopes are approved.
- [ ] ReleaseGuard appears in a Jira project's project navigation.

## Dashboard scenarios

Create a test project with representative issues, then verify:

- [ ] A High/Highest priority unresolved issue is surfaced as high-priority risk; only explicit Blocker priority, blocker labels or blocker language count as blockers.
- [ ] An issue with a due date in the past is marked overdue.
- [ ] An unassigned issue increments the unassigned count and creates a recommendation.
- [ ] An issue with a resolved status or resolution is excluded from open blockers.
- [ ] A summary containing a material risk term is flagged for review.
- [ ] Jira issue keys link to the corresponding issue.
- [ ] Refresh re-queries Jira and updates the dashboard.
- [ ] A project with no issues shows **No data**, not a misleading Ready score.
- [ ] A project with more than 100 issues paginates and clearly reports when the 500-issue cap is reached.
- [ ] A user without access to the project receives a clear Jira permission error.

## Remediation

- [ ] Clicking a recommendation action creates one Jira Task in the same project.
- [ ] The task includes the `releaseguard` and `release-readiness` labels.
- [ ] The success message shows the created issue key.
- [ ] The dashboard refreshes after task creation.
- [ ] No task is created just by opening or analyzing the dashboard.
- [ ] No remediation action is offered for an empty project.

## Rovo

- [ ] The Release Readiness Guide agent is visible when Rovo is enabled.
- [ ] The agent calls Get release overview before assessing a project.
- [ ] The response uses actual Jira issue keys and returned counts.
- [ ] The agent explains that the score is advisory.
- [ ] The agent asks for a project key if it is missing.
- [ ] The agent creates a task only after an explicit user request.
- [ ] The release-readiness-review skill is available to the agent.

## MCP (Preview)

- [ ] Site/org admin enables the ReleaseGuard MCP tools.
- [ ] An MCP client completes Atlassian OAuth consent.
- [ ] `get-release-overview` returns the same evidence as the Jira dashboard.
- [ ] `create-remediation-task` creates a Jira Task only when called intentionally.
- [ ] The client is restricted to sites where the app is installed and tools are enabled.

## Before the competition recording

- [ ] Use a clean demo project with synthetic issues, not customer data.
- [ ] Show the issue keys behind at least one risk finding.
- [ ] Demonstrate a real Jira task creation.
- [ ] Demonstrate the Rovo Agent.
- [ ] Mention MCP as Preview if it is shown.
- [ ] Do not describe planned Bitbucket or Confluence integrations as implemented.
