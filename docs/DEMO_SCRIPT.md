# ReleaseGuard demo script (2–3 minutes)

## Opening

"ReleaseGuard helps engineering teams answer a deceptively difficult question: are we actually ready to ship? Instead of relying on status meetings and gut feel, it turns the work already tracked in Jira into an explainable release-risk picture."

## Live walkthrough

1. Open a Jira project and select ReleaseGuard from the project navigation.
2. Point out the readiness score and status. Explain that the score is a transparent triage heuristic, not a guarantee.
3. Show blocker, overdue and high-priority counts.
4. Open the recommendations and show the Jira issue keys behind each finding.
5. Review the open work table and identify an owner or due-date gap.
6. Click the create-task action for one recommendation. Show the newly created Jira Task and its ReleaseGuard labels.
7. Open the Release Readiness Guide Rovo Agent. Ask: "Is project DEMO ready to release?" Replace DEMO with the actual demo project key.
8. Show that the agent calls the overview action and grounds its response in the returned Jira evidence.
9. If available, demonstrate the ReleaseGuard MCP tools from Rovo Studio or an approved MCP client.

## Close

"ReleaseGuard does not silently approve releases or change your workflow. It gives the team an evidence-backed starting point, keeps humans in control, and turns the next best action into work the team can actually track."

## Before recording

- Install the app on a Jira Cloud development site.
- Create sample issues covering a blocker, overdue task, unassigned issue and resolved issue.
- Verify the project key and issue counts.
- Verify the app can create a Jira Task as the signed-in user.
- Confirm the Rovo Agent is available on the site.
- Do not show private customer data, API tokens or admin screens.
