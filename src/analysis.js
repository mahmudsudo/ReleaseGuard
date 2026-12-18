const HIGH_PRIORITIES = new Set(['Highest', 'High', 'Blocker', 'Critical']);
const BLOCKER_TERMS = /\\b(blocker|blocking|release[- ]?stopper|cannot ship|must fix before release)\\b/i;
const RISK_TERMS = /\\b(security|data loss|migration|breaking change|regression|outage|payment failure)\\b/i;

function daysOverdue(dateValue, now = new Date()) {
  if (!dateValue) return 0;
  const due = new Date(`${dateValue}T23:59:59`);
  if (Number.isNaN(due.getTime()) || due >= now) return 0;
  return Math.floor((now - due) / 86400000) + 1;
}

function isResolved(issue) {
  return Boolean(issue?.fields?.resolution) ||
    /done|closed|resolved/i.test(issue?.fields?.status?.name || '');
}

function classifyIssue(issue, now = new Date()) {
  const fields = issue.fields || {};
  const summary = fields.summary || '';
  const labels = fields.labels || [];
  const priority = fields.priority?.name || 'Unprioritized';
  const overdueDays = isResolved(issue) ? 0 : daysOverdue(fields.duedate, now);
  const blocker = !isResolved(issue) &&
    (priority === 'Blocker' ||
      labels.some(label => /blocker|release-blocker/i.test(label)) ||
      BLOCKER_TERMS.test(summary));
  const highPriority = !isResolved(issue) && HIGH_PRIORITIES.has(priority);
  const risk = !isResolved(issue) &&
    (blocker || highPriority || overdueDays > 0 || RISK_TERMS.test(summary));

  return {
    key: issue.key,
    summary,
    status: fields.status?.name || 'Unknown',
    priority,
    assignee: fields.assignee?.displayName || 'Unassigned',
    dueDate: fields.duedate || null,
    overdueDays,
    blocker,
    highPriority,
    risk,
    resolved: isResolved(issue),
    issueType: fields.issuetype?.name || 'Issue',
    labels
  };
}

function analyzeIssues(issues = [], now = new Date()) {
  const classified = issues.map(issue => classifyIssue(issue, now));
  if (!classified.length) {
    return {
      score: null,
      status: 'No data',
      totals: { total: 0, open: 0, resolved: 0, blockers: 0, overdue: 0, highRisk: 0, unassigned: 0 },
      recommendations: [{
        title: 'No Jira work items found',
        detail: 'Add or link work items to this project before assessing release readiness.',
        severity: 'medium',
        issueKeys: []
      }],
      issues: []
    };
  }
  const open = classified.filter(issue => !issue.resolved);
  const blockers = open.filter(issue => issue.blocker);
  const overdue = open.filter(issue => issue.overdueDays > 0);
  const risks = open.filter(issue => issue.risk);
  const highRisk = open.filter(issue => issue.highPriority);
  const highPriorityNonBlockers = highRisk.filter(issue => !issue.blocker);

  const penalty = blockers.length * 15 +
    overdue.length * 8 +
    highPriorityNonBlockers.length * 5 +
    Math.max(0, risks.length - blockers.length - overdue.length - highPriorityNonBlockers.length) * 3;
  const score = Math.max(0, Math.min(100, 100 - penalty));

  const recommendations = [];
  if (blockers.length) recommendations.push({
    title: 'Resolve release blockers',
    detail: `${blockers.length} high-priority or explicitly blocking issue(s) remain open.`,
    severity: 'critical',
    issueKeys: blockers.slice(0, 5).map(issue => issue.key)
  });
  if (highPriorityNonBlockers.length) recommendations.push({
    title: 'Review high-priority work',
    detail: `${highPriorityNonBlockers.length} high-priority issue(s) need explicit release-owner review.`,
    severity: 'high',
    issueKeys: highPriorityNonBlockers.slice(0, 5).map(issue => issue.key)
  });
  if (overdue.length) recommendations.push({
    title: 'Re-plan overdue work',
    detail: `${overdue.length} open issue(s) have passed their due date.`,
    severity: 'high',
    issueKeys: overdue.slice(0, 5).map(issue => issue.key)
  });
  const unassigned = open.filter(issue => issue.assignee === 'Unassigned');
  if (unassigned.length) recommendations.push({
    title: 'Assign accountable owners',
    detail: `${unassigned.length} open issue(s) have no assignee.`,
    severity: 'medium',
    issueKeys: unassigned.slice(0, 5).map(issue => issue.key)
  });
  if (!recommendations.length) recommendations.push({
    title: 'Keep the release green',
    detail: 'No obvious blockers or overdue issues were found in the issues returned by Jira.',
    severity: 'positive',
    issueKeys: []
  });

  return {
    score,
    status: score >= 85 ? 'Ready' : score >= 65 ? 'At risk' : 'Blocked',
    totals: {
      total: classified.length,
      open: open.length,
      resolved: classified.length - open.length,
      blockers: blockers.length,
      overdue: overdue.length,
      highRisk: highRisk.length,
      unassigned: unassigned.length
    },
    recommendations,
    issues: classified.sort((a, b) =>
      Number(b.blocker) - Number(a.blocker) ||
      b.overdueDays - a.overdueDays ||
      Number(b.highPriority) - Number(a.highPriority) ||
      a.summary.localeCompare(b.summary)
    )
  };
}

module.exports = { analyzeIssues, classifyIssue, daysOverdue };
