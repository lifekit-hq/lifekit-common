#!/usr/bin/env node
/**
 * CodeQL queue gate (.github/workflows/codeql.yml, job `CodeQL queue gate`).
 *
 * GitHub does not apply the main ruleset's code_scanning rule to a merge queue's groups, so a
 * queued merge could land an alert the pull request gate would have stopped. This job reads the
 * alerts of the queue commit and of main, and fails on an alert the queue commit adds: a security
 * alert at medium or higher that main does not already carry. Alerts main already has do not
 * fail the queue, as the pull request gate ignores them.
 *
 * Usage: node scripts/codeql-queue-gate.mjs <analyses.json> <queue-alerts.json> <main-alerts.json>
 *   analyses.json     the code-scanning analyses recorded for the queue commit
 *   queue-alerts.json the open alerts on the queue ref
 *   main-alerts.json  the open alerts on main
 * Exits 1 when no analysis exists for the queue commit (the gate fails closed) or when a new
 * medium-or-higher security alert exists; 0 otherwise.
 */
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const GATED_SEVERITIES = new Set(['critical', 'high', 'medium']);

// An alert's identity across refs: the rule, the file and the message. The line is left out,
// because an unrelated edit above a finding moves it without making a new alert.
export const alertKey = alert =>
  [
    alert.rule.id,
    alert.most_recent_instance.location.path,
    alert.most_recent_instance.message.text,
  ].join('\n');

export const isGated = alert => GATED_SEVERITIES.has(alert.rule.security_severity_level);

// The gated alerts of the queue that main does not carry, matched as a multiset so a second copy
// of a finding main already has counts as new.
export function newAlerts(queueAlerts, mainAlerts) {
  const remaining = new Map();
  for (const alert of mainAlerts.filter(isGated)) {
    const key = alertKey(alert);
    remaining.set(key, (remaining.get(key) ?? 0) + 1);
  }
  return queueAlerts.filter(isGated).filter(alert => {
    const key = alertKey(alert);
    const left = remaining.get(key) ?? 0;
    if (left > 0) {
      remaining.set(key, left - 1);
      return false;
    }
    return true;
  });
}

export function verdict(analyses, queueAlerts, mainAlerts) {
  if (analyses.length === 0) {
    return ['no CodeQL analysis is recorded for the queue commit, so the queue cannot be gated'];
  }
  return newAlerts(queueAlerts, mainAlerts).map(
    alert =>
      `new ${alert.rule.security_severity_level} CodeQL alert ${alert.rule.id} at ` +
      `${alert.most_recent_instance.location.path}: ${alert.most_recent_instance.message.text}`
  );
}

const isMain = process.argv[1] === fileURLToPath(import.meta.url);
if (isMain) {
  const [analysesPath, queuePath, mainPath] = process.argv.slice(2);
  if (!analysesPath || !queuePath || !mainPath) {
    console.error(
      'usage: codeql-queue-gate.mjs <analyses.json> <queue-alerts.json> <main-alerts.json>'
    );
    process.exit(2);
  }
  const read = path => JSON.parse(readFileSync(path, 'utf8'));
  const problems = verdict(read(analysesPath), read(queuePath), read(mainPath));
  for (const problem of problems) console.error(`CodeQL queue gate: ${problem}`);
  if (problems.length === 0) console.log('CodeQL queue gate: no new medium or higher alert');
  process.exit(problems.length === 0 ? 0 : 1);
}
