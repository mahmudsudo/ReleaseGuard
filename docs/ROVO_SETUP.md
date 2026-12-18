# Rovo setup

ReleaseGuard includes a Rovo Agent, a reusable release-review skill and an MCP module.

## Enable the Rovo Agent

1. Deploy and install ReleaseGuard on your Atlassian Cloud Jira site.
2. Confirm Rovo is enabled for the site.
3. Open Rovo and select **Release Readiness Guide**.
4. Try: "Is project DEMO ready to release?" Replace DEMO with a real project key the current user can access.
5. Confirm the agent calls the overview action and grounds its response in Jira issue keys and counts.

## Connect the MCP tools (Preview)

The MCP module exposes two tools:

- `get-release-overview` — read a project's release readiness assessment.
- `create-remediation-task` — create a Jira Task when explicitly requested.

External MCP access is disabled by default. A site or organization admin must enable the app's MCP tools in Atlassian Administration under **Apps → Sites → [site] → Connected apps**. Then configure the client with:

```text
https://mcp.atlassian.com/forge/<appId>
```

Use the UUID portion of `app.id` in `manifest.yml` after `forge register`. The client completes Atlassian's OAuth 2.1 consent flow; the user selects an installed site and approves the requested tools and scopes.

MCP is a Preview capability. Do not assume it is enabled for every tenant or third-party client.
