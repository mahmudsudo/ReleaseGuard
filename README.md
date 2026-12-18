# ReleaseGuard

**Release readiness intelligence for Jira teams.**

ReleaseGuard helps engineering teams understand whether a project is ready to ship. It reads Jira work items, highlights delivery risks, calculates an explainable readiness score, and turns recommendations into actionable Jira tasks.

## Current capabilities

- Jira project page built with Atlassian Forge Custom UI.
- Live project issue retrieval from Jira Cloud.
- Explainable readiness score based on open blockers, overdue work, priority and risk indicators.
- Prioritized release recommendations with linked Jira issue keys.
- Open-issue table with status, priority, owner, due date and risk classification.
- Create remediation tasks directly in the current Jira project.
- Unit tests for the risk-analysis engine.

## Product principles

1. **Evidence over vague AI claims.** Every finding is grounded in Jira issue data.
2. **Explainable scoring.** The score is a transparent heuristic, not an opaque model prediction.
3. **Human control.** ReleaseGuard creates suggested work items; it does not silently change issue status or ship code.
4. **Least privilege.** The initial release requests Jira work/project read access and Jira work write access only for remediation tasks.

## Requirements

- Node.js 20 or newer
- npm
- Atlassian Forge CLI
- An Atlassian Cloud development site with Jira

## Local setup

```bash
npm install
npm test
npm run build
```

## Register and deploy to Forge

The app must be registered to an Atlassian developer account before its first deployment. From the repository root:

```bash
forge login
forge register
forge deploy
forge install
```

Choose the Jira site and grant the requested permissions during installation. For subsequent updates:

```bash
npm test
npm run build
forge deploy
```

Open a Jira project and select **ReleaseGuard** from the project navigation.

## How the readiness score works

The initial score starts at 100 and applies transparent penalties:

- 15 points per unresolved blocker/high-priority issue.
- 8 points per overdue open issue.
- 5 points per additional high-priority open issue.
- 3 points for other risk-indicating open issues.

The score is clamped between 0 and 100. Labels, priority, due dates, status and summary text are used as evidence. This is a triage aid, not a certification that a release is safe.

## Current scope and limitations

The first working integration is Jira Cloud, with a Rovo Agent and Rovo MCP actions for the same evidence-led analysis. Bitbucket pull-request checks, Confluence documentation coverage, historical trend analysis and configurable release windows are planned follow-on capabilities and are not represented as implemented in this version.

Jira search is capped at 100 issues per project in this initial release. Large-project pagination and configurable filters are planned.

## Security

- No API tokens or credentials are stored in source code.
- Jira API calls are made through the current user's Forge context so the app respects that user's Jira permissions.
- Remediation tasks are created only after a user clicks the corresponding action.
- The readiness score is advisory and must be reviewed by the release owner.\n- Rovo MCP is a Preview capability; external client access must be enabled by a site or organization admin and requires user consent.

## Tests

```bash
npm test
```

## License

MIT
