# Architecture

## Runtime

ReleaseGuard is a Forge app with a Jira project page (Custom UI), a resolver backend, and Rovo action modules.

- **Frontend:** Vite-built static assets in `frontend/`, emitted to `static/dist/`.
- **Backend:** Forge functions in `src/index.js`.
- **Risk engine:** pure, deterministic issue classification in `src/analysis.js`.
- **Agent surface:** `rovo:agent` uses the two app actions; `rovo:mcp` exposes the same actions as MCP tools (Preview).

## Data flow

1. Jira project context supplies a project key.
2. The resolver queries Jira issue search as the current user.
3. Up to five pages of 100 issues are retrieved.
4. The risk engine classifies issues and calculates an explainable score.
5. The dashboard renders counts, recommendations and the highest-risk open issues.
6. A user-initiated remediation action creates a Jira Task in the same project.

## Trust boundaries

- The browser does not receive Jira credentials.
- Jira REST requests run in Forge using `api.asUser()`, preserving the invoking user's product permissions.
- The app does not update or transition existing Jira issues.
- The Rovo agent is instructed to fetch evidence before making release claims and to create tasks only on explicit user request.
- The readiness score is a heuristic. It is not a release approval or a security certification.

## Current limits

- Jira Cloud only.
- Up to 500 issues are analyzed per invocation.
- Risk signals use Jira priority, status, labels, due dates and summary text.
- No Bitbucket PR, Confluence page, CI pipeline or deployment telemetry is included yet.
