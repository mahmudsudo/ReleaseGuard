const api = require('@forge/api');
const Resolver = require('@forge/resolver');
const { analyzeIssues } = require('./analysis');

const resolver = new Resolver();
const FIELDS = [
  'summary', 'status', 'priority', 'assignee', 'duedate',
  'issuetype', 'labels', 'created', 'updated', 'resolution'
].join(',');

function getProjectKey(req) {
  return req.payload?.projectKey ||
    req.context?.extension?.project?.key ||
    req.context?.jira?.project?.key ||
    null;
}

async function fetchProjectIssues(projectKey) {
  const jql = `project = "${projectKey.replace(/"/g, '\\"')}" ORDER BY priority DESC, updated DESC`;
  const issues = [];
  let nextPageToken = null;
  let pages = 0;
  let isTruncated = false;
  let reportedTotal = null;

  do {
    const params = new URLSearchParams({
      jql,
      maxResults: '100',
      fields: FIELDS
    });
    if (nextPageToken) params.set('nextPageToken', nextPageToken);

    const response = await api.asApp().requestJira(
      `/rest/api/3/search/jql?${params.toString()}`,
      { headers: { Accept: 'application/json' } }
    );
    if (!response.ok) {
      const detail = await response.text();
      throw new Error(`Jira issue search failed (${response.status}): ${detail.slice(0, 400)}`);
    }
    const data = await response.json();
    issues.push(...(data.issues || []));
    if (typeof data.total === 'number') reportedTotal = data.total;
    nextPageToken = data.nextPageToken || null;
    pages += 1;
    if (nextPageToken && pages >= 5) {
      isTruncated = true;
      break;
    }
  } while (nextPageToken);

  return {
    issues,
    total: reportedTotal ?? (isTruncated ? null : issues.length),
    truncated: isTruncated
  };
}

resolver.define('getReleaseOverview', async req => {
  const projectKey = getProjectKey(req);
  if (!projectKey) throw new Error('Open ReleaseGuard from a Jira project to analyze that project.');
  const { issues, total, truncated } = await fetchProjectIssues(projectKey);
  const analysis = analyzeIssues(issues);
  return {
    projectKey,
    fetched: issues.length,
    totalAvailable: total ?? (truncated ? `${issues.length}+` : issues.length),
    truncated,
    generatedAt: new Date().toISOString(),
    ...analysis
  };
});

resolver.define('createRemediationIssue', async req => {
  const projectKey = getProjectKey(req);
  const summary = String(req.payload?.summary || '').trim().slice(0, 240);
  const description = String(req.payload?.description || '').trim().slice(0, 3000);
  if (!projectKey) throw new Error('Project context is missing.');
  if (!summary) throw new Error('A remediation summary is required.');

  const body = {
    fields: {
      project: { key: projectKey },
      summary,
      issuetype: { name: 'Task' },
      description: {
        type: 'doc',
        version: 1,
        content: description ? [{
          type: 'paragraph',
          content: [{ type: 'text', text: description }]
        }] : []
      },
      labels: ['releaseguard', 'release-readiness']
    }
  };
  const response = await api.asApp().requestJira('/rest/api/3/issue', {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Could not create Jira task (${response.status}): ${detail.slice(0, 400)}`);
  }
  const created = await response.json();
  return {
    key: created.key,
    id: created.id,
    browseUrl: `/browse/${created.key}`
  };
});

resolver.define('healthCheck', async () => ({
  ok: true,
  service: 'ReleaseGuard',
  version: '0.1.0'
}));

exports.handler = resolver.getDefinitions();
