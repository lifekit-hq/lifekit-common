import assert from 'node:assert/strict';
import {describe, it} from 'node:test';

import {newAlerts, verdict} from '../codeql-queue-gate.mjs';

// Shaped like the code-scanning alerts API: the shape of projects/tokens/whats-new/parse.mjs's
// open alerts on main.
const alert = ({
  id = 1,
  rule = 'js/polynomial-redos',
  severity = 'high',
  path,
  message,
  line = 67,
}) => ({
  number: id,
  rule: {id: rule, security_severity_level: severity, severity: 'warning'},
  most_recent_instance: {
    location: {path, start_line: line},
    message: {text: message},
  },
});

const REDOS = {
  rule: 'js/polynomial-redos',
  path: 'projects/tokens/whats-new/parse.mjs',
  message:
    "This regular expression that depends on library input may run slow on strings with many repetitions of 'a'.",
};
const ON_MAIN = alert({id: 9, ...REDOS});

describe('codeql-queue-gate', () => {
  it('fails on a medium or higher alert the queue commit adds', () => {
    const queue = [
      ON_MAIN,
      alert({
        id: 20,
        rule: 'js/code-injection',
        severity: 'critical',
        path: 'scripts/probe.mjs',
        message: 'Code injection.',
      }),
    ];
    const found = newAlerts(queue, [ON_MAIN]);
    assert.deepEqual(
      found.map(a => a.rule.id),
      ['js/code-injection']
    );
  });

  it('fails on a medium alert, the lowest severity the gate reads', () => {
    const medium = alert({
      id: 26,
      rule: 'js/http-to-file-access',
      severity: 'medium',
      path: 'projects/tokens/screen/engine.mjs',
      message: 'Write to file system depends on untrusted data.',
    });
    assert.deepEqual(
      newAlerts([medium], []).map(a => a.rule.id),
      ['js/http-to-file-access']
    );
  });

  it('ignores an alert main already carries, even when its line moved', () => {
    const moved = alert({id: 21, ...REDOS, line: 133});
    assert.deepEqual(newAlerts([moved], [ON_MAIN]), []);
  });

  it('counts a second copy of a finding main already has as new', () => {
    const copy = alert({id: 22, ...REDOS, line: 96});
    assert.deepEqual(
      newAlerts([ON_MAIN, copy], [ON_MAIN]).map(a => a.number),
      [22]
    );
  });

  it('ignores alerts below medium and alerts without a security severity', () => {
    const low = alert({
      id: 23,
      rule: 'js/unused-local-variable',
      severity: 'low',
      path: 'scripts/x.mjs',
      message: 'Unused.',
    });
    const quality = alert({
      id: 24,
      rule: 'js/trivial-conditional',
      severity: null,
      path: 'scripts/x.mjs',
      message: 'Trivial.',
    });
    assert.deepEqual(newAlerts([low, quality], []), []);
  });

  it('fails closed when no analysis is recorded for the queue commit', () => {
    const problems = verdict([], [], [ON_MAIN]);
    assert.match(problems.join('\n'), /no CodeQL analysis is recorded/);
  });

  it('reports a new alert with its rule, file and message', () => {
    const probe = alert({
      id: 25,
      rule: 'js/code-injection',
      severity: 'critical',
      path: 'scripts/probe.mjs',
      message: 'Code injection.',
    });
    const problems = verdict([{id: 1}], [probe], []);
    assert.deepEqual(problems, [
      'new critical CodeQL alert js/code-injection at scripts/probe.mjs: Code injection.',
    ]);
  });

  it('passes when the queue commit adds nothing and main has its own alerts', () => {
    assert.deepEqual(verdict([{id: 1}], [ON_MAIN], [ON_MAIN]), []);
  });
});
