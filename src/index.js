const api = require('@forge/api');
const { route } = api;
const resolverModule = require('@forge/resolver');
const Resolver = resolverModule.default || resolverModule;
const { analyzeIssues } = require('./analysis');

const resolver = new Resolver();
const FIELDS = [
  'summary', 'status', 'priority', 'assignee', 'duedate',
  'issuetype', 'labels', 'created', 'updated', 'resolution'
].join(',');

function getProjectKey(req) {
  return String(
    req.payload?.projectKey ||
    req.context?.extension?.project?.key ||
    req.context?.jira?.project?.key ||
    ''
  ).trim().toUpperCase();
}

async function fetchProjectIssues(projectKey) {
  if (!/^[A-Z][A-Z0-9_]{1,19}$/.test(projectKey)) {
    throw new Error('The Jira project key is invalid.');
  }

  const jql = `project = "${projectKey}" ORDER BY priority DESC, updated DESC`;
  const issues = [];
  let nextPageToken = null;
  let pages = 0;
  let isTruncated = false;
  let reportedTotal = null;

  do {
    const searchRoute = nextPageToken
      ? route`/rest/api/3/search/jql?jql=${jql}&maxResults=100&fields=${FIELDS}&nextPageToken=${nextPageToken}`
      : route`/rest/api/3/search/jql?jql=${jql}&maxResults=100&fields=${FIELDS}`;

    const response = await api.asUser().requestJira(
      searchRoute,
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

async function getOverview(projectKey) {
  if (!projectKey) throw new Error('A Jira project key is required.');
  const { issues, total, truncated } = await fetchProjectIssues(projectKey);
  return {
    projectKey,
    fetched: issues.length,
    totalAvailable: total ?? (truncated ? `${issues.length}+` : issues.length),
    truncated,
    generatedAt: new Date().toISOString(),
    ...analyzeIssues(issues)
  };
}

async function createRemediation(projectKey, summaryInput, descriptionInput) {
  const summary = String(summaryInput || '').trim().slice(0, 240);
  const description = String(descriptionInput || '').trim().slice(0, 3000);
  if (!projectKey) throw new Error('A Jira project key is required.');
  if (!/^[A-Z][A-Z0-9_]{1,19}$/.test(projectKey)) {
    throw new Error('The Jira project key is invalid.');
  }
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
  const response = await api.asUser().requestJira(route`/rest/api/3/issue`, {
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
}

resolver.define('getReleaseOverview', async req => {
  const projectKey = getProjectKey(req);
  if (!projectKey) throw new Error('Open ReleaseGuard from a Jira project to analyze that project.');
  return getOverview(projectKey);
});

resolver.define('createRemediationIssue', async req => {
  const projectKey = getProjectKey(req);
  return createRemediation(projectKey, req.payload?.summary, req.payload?.description);
});

resolver.define('healthCheck', async () => ({
  ok: true,
  service: 'ReleaseGuard',
  version: '0.2.0'
}));

exports.rovoGetOverview = async ({ payload = {} }) =>
  getOverview(String(payload.projectKey || '').trim().toUpperCase());

exports.rovoCreateRemediation = async ({ payload = {} }) =>
  createRemediation(
    String(payload.projectKey || '').trim().toUpperCase(),
    payload.summary,
    payload.description
  );

exports.handler = resolver.getDefinitions();
