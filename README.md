# ReleaseGuard

**Release readiness intelligence for Jira teams.**

ReleaseGuard helps engineering teams understand whether a project is ready to ship. It reads Jira work items, highlights delivery risks, calculates an explainable readiness score, and turns recommendations into actionable Jira tasks.

## Current capabilities

- Jira project page built with Atlassian Forge Custom UI.
- Live Jira Cloud issue retrieval, with pagination up to 500 issues per analysis.
- Explainable readiness score based on blockers, overdue work, priority and risk indicators.
- Prioritized recommendations with the Jira issue keys supporting each finding.
- Open-work table with status, priority, owner, due date and risk classification.
- User-triggered creation of remediation tasks in the current Jira project.
- Release Readiness Guide Rovo Agent for natural-language analysis.
- ReleaseGuard MCP tools exposing release overview and remediation actions to compatible agents (Preview).
- A reusable Rovo skill that standardizes evidence-led release reviews.
- Automated unit tests and frontend build in GitHub Actions.

## Product principles

1. **Evidence over vague AI claims.** Findings are grounded in Jira issue data returned by the connected workspace.
2. **Explainable scoring.** The score is a transparent heuristic, not an opaque model prediction.
3. **Human control.** ReleaseGuard suggests work; it does not silently transition issues, assign people or approve releases.
4. **Least privilege.** Jira requests run as the current user and respect that user's permissions.

## Requirements

- Node.js 20 or newer
- npm
- Atlassian Forge CLI 16.2 or newer (`npm install -g @forge/cli@16.2.0`)
- An Atlassian Cloud development site with Jira
- Rovo enabled on the site to use the Agent and MCP capabilities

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
forge lint
npm run build
forge deploy
forge install
```

Choose the Jira site and grant the requested permissions during installation. For subsequent updates:

```bash
npm test
npm run build
forge deploy
```

Open a Jira project and select **ReleaseGuard** from the project navigation. The Rovo Agent appears in the site's Rovo experience after the app is deployed and installed.

## How the readiness score works

The initial score starts at 100 and applies transparent penalties:

- 15 points per explicit unresolved blocker (Blocker priority, blocker label or blocker language).
- 8 points per overdue open issue.
- 5 points per high-priority open issue that is not already classified as a blocker.
- 3 points for other risk-indicating open issues.

The score is clamped between 0 and 100. Labels, priority, due dates, status and summary text are used as evidence. This is a triage aid, not a certification that a release is safe.

## Current scope and limitations

The first integration is Jira Cloud. The dashboard and Rovo tools analyze the same Jira evidence. Bitbucket pull-request checks, Confluence documentation coverage, historical trend analysis and configurable release windows are planned follow-on capabilities and are not represented as implemented in this version.

Each analysis retrieves up to five pages of 100 Jira issues. If more results remain, the response marks the result as truncated. Risk detection currently uses Jira priority, status, labels, due dates and summary text.

## Security

- No API tokens or credentials are stored in source code.
- Jira API calls use Forge's current-user context so project permissions and issue security are respected.
- Remediation tasks are created only after an explicit user action.
- The Rovo Agent is instructed to retrieve evidence before making release claims and to create work only when requested.
- The readiness score is advisory and must be reviewed by the release owner.
- Rovo MCP is a Preview capability. External client access must be enabled by a site or organization admin and requires user consent.

## Tests

```bash
npm test
```

## License

MIT
