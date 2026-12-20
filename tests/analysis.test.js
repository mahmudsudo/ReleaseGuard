const test = require('node:test');
const assert = require('node:assert/strict');
const { analyzeIssues, classifyIssue, daysOverdue } = require('../src/analysis');

const now = new Date('2026-12-18T12:00:00Z');
const issue = (key, fields = {}) => ({
  key,
  fields: {
    summary: 'Routine work',
    status: { name: 'To Do' },
    priority: { name: 'Medium' },
    assignee: { displayName: 'Ada' },
    issuetype: { name: 'Task' },
    labels: [],
    ...fields
  }
});

test('daysOverdue returns zero for missing and future due dates', () => {
  assert.equal(daysOverdue(null, now), 0);
  assert.equal(daysOverdue('2026-12-20', now), 0);
});

test('classifies high priority separately from explicit blockers', () => {
  const result = classifyIssue(issue('RG-1', { priority: { name: 'High' } }), now);
  assert.equal(result.blocker, false);
  assert.equal(result.highPriority, true);
  assert.equal(result.resolved, false);
});

test('classifies an explicitly labelled release blocker', () => {
  const result = classifyIssue(issue('RG-1', { labels: ['release-blocker'] }), now);
  assert.equal(result.blocker, true);
});

test('resolved issues do not count as blockers or overdue', () => {
  const result = classifyIssue(issue('RG-2', {
    priority: { name: 'Highest' },
    duedate: '2026-12-01',
    resolution: { name: 'Done' }
  }), now);
  assert.equal(result.blocker, false);
  assert.equal(result.overdueDays, 0);
});

test('readiness score decreases when blockers and overdue work exist', () => {
  const clean = analyzeIssues([issue('RG-1')], now);
  const risky = analyzeIssues([
    issue('RG-2', { priority: { name: 'Highest' } }),
    issue('RG-3', { duedate: '2026-12-01' })
  ], now);
  assert.ok(risky.score < clean.score);
  assert.equal(risky.totals.blockers, 0);
  assert.equal(risky.totals.highRisk, 1);
  assert.equal(risky.totals.overdue, 1);
});

test('empty project returns an explicit no-data state', () => {
  const result = analyzeIssues([], now);
  assert.equal(result.score, null);
  assert.equal(result.totals.total, 0);
  assert.equal(result.status, 'No data');
  assert.equal(result.recommendations[0].severity, 'medium');
});

test('classifies blocker and risk keywords in summaries', () => {
  const blocker = classifyIssue(issue('RG-4', { summary: 'Release blocker: migration cannot ship' }), now);
  assert.equal(blocker.blocker, true);
  const risk = classifyIssue(issue('RG-5', { summary: 'Payment failure regression needs review' }), now);
  assert.equal(risk.risk, true);
  assert.equal(risk.blocker, false);
});
