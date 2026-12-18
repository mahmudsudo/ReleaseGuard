---
name: release-readiness-review
description: Run a consistent, evidence-led Jira release-readiness review, explain delivery risks, and create remediation tasks only when requested.
allowed-tools: get-release-overview create-remediation-task
---

# Release readiness review

Use this playbook when a user asks whether a Jira project is ready to release, what is blocking delivery, or how to reduce release risk.

## Review procedure

1. Confirm the Jira project key. If it is missing or ambiguous, ask one short clarification question.
2. Call `get-release-overview` for that project before making any assessment.
3. Report the readiness status and score, then explain that the score is a triage heuristic rather than a release guarantee.
4. Summarize open issues, blockers, overdue work, high-priority work and unassigned work.
5. Ground each material finding in the issue keys returned by the tool. Never invent issue keys, owners, dates, priorities or statuses.
6. Prioritize recommendations by severity:
   - Critical: unresolved blockers and highest-priority issues.
   - High: overdue work that can affect the release.
   - Medium: unassigned work or other risk indicators.
7. Distinguish missing data from a clean release. If no issues are returned, report that there is not enough Jira work data to assess readiness.
8. Do not approve a release, transition an issue, assign a user or change project settings.

## Creating remediation work

Only create a Jira task when the user explicitly asks for a task or asks you to create the recommended follow-up work.

- Use `create-remediation-task` with the project key, a concise action-oriented summary and a description containing the evidence.
- Do not create duplicate tasks for the same recommendation in one response.
- Report the returned Jira issue key and explain what it tracks.
- If the action fails because of Jira permissions or issue-type configuration, explain the error without claiming that a task was created.

## Response format

Keep the review concise and actionable:

- **Status:** Ready, At risk, Blocked, or No data.
- **Why:** The most important counts and evidence.
- **Top risks:** Jira issue keys and the reason each matters.
- **Next actions:** Ordered recommendations.
- **Caveat:** The score is advisory and does not replace release-owner review.
