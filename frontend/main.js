import { invoke, view } from '@forge/bridge';
import './styles.css';

const app = document.querySelector('#app');
let projectKey = null;
let siteUrl = '';
let overview = null;
let busy = false;

const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));

function scoreTone(score) {
  if (score === null || score === undefined) return 'neutral';
  return score >= 85 ? 'good' : score >= 65 ? 'warn' : 'bad';
}

function renderLoading(message = 'Analyzing Jira project…') {
  app.innerHTML = `<div class="boot"><span class="spinner"></span><p>${escapeHtml(message)}</p></div>`;
}

function renderError(error) {
  app.innerHTML = `
    <main class="shell">
      <header class="topbar"><div class="brand"><span class="brand-mark">R</span><span>ReleaseGuard</span></div></header>
      <section class="error-panel">
        <div class="error-icon">!</div>
        <h1>We couldn't analyze this project</h1>
        <p>${escapeHtml(error?.message || error || 'An unexpected error occurred.')}</p>
        <button class="button primary" id="retry">Try again</button>
      </section>
    </main>`;
  document.querySelector('#retry')?.addEventListener('click', loadOverview);
}

function render() {
  if (!overview) return;
  const { score, status, totals, recommendations, issues, fetched, totalAvailable, truncated, generatedAt } = overview;
  const tone = scoreTone(score);
  const visibleIssues = issues.filter(issue => !issue.resolved).slice(0, 12);
  app.innerHTML = `
    <main class="shell">
      <header class="topbar">
        <div class="brand"><span class="brand-mark">R</span><span>ReleaseGuard</span><span class="brand-sub">RELEASE INTELLIGENCE</span></div>
        <div class="top-actions"><span class="project-chip">${escapeHtml(projectKey || 'Project')}</span><button class="button ghost" id="refresh" ${busy ? 'disabled' : ''}>↻ Refresh</button></div>
      </header>
      <section class="hero">
        <div><p class="eyebrow">PROJECT RELEASE OVERVIEW</p><h1>Ship with confidence.</h1><p class="muted">A live assessment of delivery risk from your Jira project.</p></div>
        <div class="updated">Updated ${new Date(generatedAt).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}</div>
      </section>
      <section class="overview-grid">
        <article class="score-card">
          <div class="card-heading"><span>RELEASE READINESS</span><span class="status-pill ${tone}">${escapeHtml(status)}</span></div>
          <div class="score-row"><div class="score-ring ${tone}" style="--score:${score * 3.6}deg"><div><strong>${score === null ? '—' : score}</strong>${score === null ? '' : '<small>/100</small>'}</div></div><div class="score-copy"><h2>${status === 'No data' ? 'Add project work.' : score >= 85 ? 'Looking good.' : score >= 65 ? 'Needs attention.' : 'Hold this release.'}</h2><p>${status === 'No data' ? 'No Jira issues were found for this project.' : `${totals.blockers} blockers · ${totals.overdue} overdue · ${totals.highRisk} high priority`}</p></div></div>
          <div class="score-foot"><span>Based on ${fetched} of ${totalAvailable} Jira issues</span>${truncated ? `<span class="warning-text">Showing first ${fetched}; more issues exist</span>` : ''}</div>
        </article>
        <article class="metric-card"><span class="metric-label">OPEN ISSUES</span><strong>${totals.open}</strong><span class="metric-note">Across this project</span><span class="metric-icon">◷</span></article>
        <article class="metric-card danger"><span class="metric-label">RELEASE BLOCKERS</span><strong>${totals.blockers}</strong><span class="metric-note">Need immediate attention</span><span class="metric-icon">!</span></article>
        <article class="metric-card"><span class="metric-label">OVERDUE</span><strong>${totals.overdue}</strong><span class="metric-note">Past their due date</span><span class="metric-icon">⌛</span></article>
      </section>
      <section class="content-grid">
        <article class="panel recommendations">
          <div class="section-heading"><div><p class="eyebrow">WHAT TO DO NEXT</p><h2>Release recommendations</h2></div><span class="count">${recommendations.length}</span></div>
          <div class="recommendation-list">
            ${recommendations.map((item, index) => `
              <div class="recommendation">
                <span class="rec-number">${String(index + 1).padStart(2,'0')}</span>
                <div class="rec-content"><div class="rec-title-row"><h3>${escapeHtml(item.title)}</h3><span class="severity ${escapeHtml(item.severity)}">${escapeHtml(item.severity)}</span></div><p>${escapeHtml(item.detail)}</p><div class="issue-links">${item.issueKeys.map(key => `<a href="${escapeHtml(jiraBrowseUrl(key))}" target="_blank" rel="noopener noreferrer">${escapeHtml(key)}</a>`).join('')}</div></div>
                ${item.severity === 'positive' || status === 'No data' ? '' : `<button class="icon-button create-task" data-title="${escapeHtml(item.title)}" data-detail="${escapeHtml(item.detail)}" aria-label="Create Jira task">↗</button>`}
              </div>`).join('')}
          </div>
        </article>
        <article class="panel breakdown">
          <div class="section-heading"><div><p class="eyebrow">DELIVERY HEALTH</p><h2>Issue breakdown</h2></div></div>
          <div class="bar-row"><div><span>Resolved</span><strong>${totals.resolved}</strong></div><div class="bar"><i style="width:${ratio(totals.resolved, totals.total)}%"></i></div></div>
          <div class="bar-row"><div><span>Open</span><strong>${totals.open}</strong></div><div class="bar"><i class="neutral" style="width:${ratio(totals.open, totals.total)}%"></i></div></div>
          <div class="bar-row"><div><span>Unassigned</span><strong>${totals.unassigned}</strong></div><div class="bar"><i class="warning" style="width:${ratio(totals.unassigned, totals.total)}%"></i></div></div>
          <div class="breakdown-note">Readiness is a heuristic based on issue priority, due dates, blockers and risk keywords. It is not a guarantee of release safety.</div>
          <details class="methodology">
            <summary>How the score is calculated</summary>
            <ul>
              <li>Starts at 100 points.</li>
              <li>−15 per explicit unresolved blocker.</li>
              <li>−8 per overdue open issue.</li>
              <li>−5 per high-priority open issue that is not already a blocker.</li>
              <li>−3 per other risk-indicating open issue.</li>
            </ul>
            <p>Independent signals can stack for the same issue. The score is advisory, not a release approval.</p>
          </details>
        </article>
      </section>
      <section class="panel issue-panel">
        <div class="section-heading"><div><p class="eyebrow">ATTENTION REQUIRED</p><h2>Open work items</h2><p class="muted small">Highest-risk issues are shown first.</p></div><span class="count">${visibleIssues.length}</span></div>
        ${visibleIssues.length ? `<div class="table-wrap"><table><thead><tr><th>ISSUE</th><th>STATUS</th><th>PRIORITY</th><th>ASSIGNEE</th><th>DUE</th><th>RISK</th></tr></thead><tbody>${visibleIssues.map(issue => `<tr><td><a class="issue-key" href="${escapeHtml(jiraBrowseUrl(issue.key))}" target="_blank" rel="noopener noreferrer">${escapeHtml(issue.key)}</a><span class="issue-summary">${escapeHtml(issue.summary)}</span></td><td>${escapeHtml(issue.status)}</td><td><span class="priority">${escapeHtml(issue.priority)}</span></td><td>${escapeHtml(issue.assignee)}</td><td>${issue.dueDate ? escapeHtml(issue.dueDate) : '<span class="muted">—</span>'}</td><td>${issue.blocker ? '<span class="risk-tag critical">Blocker</span>' : issue.overdueDays ? `<span class="risk-tag high">${issue.overdueDays}d overdue</span>` : issue.highPriority ? '<span class="risk-tag high">High priority</span>' : issue.risk ? '<span class="risk-tag medium">Review</span>' : '<span class="risk-tag low">Normal</span>'}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">No open work items were returned by Jira.</div>'}
      </section>
      <footer><span>ReleaseGuard · Evidence-led release readiness</span><span>Data source: Jira Cloud</span></footer>
      <div id="toast" class="toast" role="status"></div>
    </main>`;
  document.querySelector('#refresh')?.addEventListener('click', loadOverview);
  document.querySelectorAll('.create-task').forEach(button => button.addEventListener('click', () =>
    createTask(button.dataset.title, button.dataset.detail)));
}

function jiraBrowseUrl(issueKey) {
  return siteUrl ? `${siteUrl.replace(/\/$/, '')}/browse/${encodeURIComponent(issueKey)}` : '#';
}

function ratio(value, total) {
  return total ? Math.round((value / total) * 100) : 0;
}

function toast(message, isError = false) {
  const node = document.querySelector('#toast');
  if (!node) return;
  node.textContent = message;
  node.className = `toast visible ${isError ? 'error' : ''}`;
  setTimeout(() => node.classList.remove('visible'), 3500);
}

async function loadOverview() {
  busy = true;
  renderLoading();
  try {
    overview = await invoke('getReleaseOverview', { projectKey });
    render();
  } catch (error) {
    renderError(error);
  } finally {
    busy = false;
  }
}

async function createTask(summary, description) {
  try {
    const created = await invoke('createRemediationIssue', { projectKey, summary: `ReleaseGuard: ${summary}`, description });
    toast(`Created Jira task ${created.key}`);
    await loadOverview();
  } catch (error) {
    toast(error?.message || 'Could not create Jira task.', true);
  }
}

async function start() {
  try {
    const context = await view.getContext();
    projectKey = context?.extension?.project?.key || context?.jira?.project?.key || null;
    siteUrl = context?.siteUrl || (context?.extension?.location ? new URL(context.extension.location).origin : '');
    if (!projectKey) throw new Error('No Jira project context was found. Open ReleaseGuard from a Jira project page.');
    await loadOverview();
  } catch (error) {
    renderError(error);
  }
}

start();
