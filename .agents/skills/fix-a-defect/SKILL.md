---
name: fix-a-defect
description: Handle a defect from the event that shows it to the verified fix - detect, triage, reproduce, fix the class, verify, learn. Use when a tracker note, a failed run on main, a service alert, an overnight run's seed or a report from outside says something is broken, or when asked to fix a bug.
---

# Fix a defect

One loop for every kept repository. It is synced from lifekit-hq/.github and is not edited in a
repository; a change goes to the source there. A repository's own facts (its tracker project,
commands, journeys) live in its `AGENTS.md`.

## 1. Detect

An event reaches you from one of five places:

- a note from the shared error tracker (S5);
- a failed run on `main`, through S5's failed-run rule;
- a service-level alert;
- an overnight run's seed, the random-user run's recorded input that broke something;
- a report from outside, such as a GitHub issue.

Keep the event's own identity: the tracker issue id, the workflow name with the commit, the alert
name, or the overnight fingerprint.

## 2. Triage

Search before filing: one problem is one task. The key is the tracker issue id, the workflow with
its commit, or the overnight fingerprint. A match gets the new event added to its task, never a
second task.

Pick one kind:

| Kind | Action |
| --- | --- |
| Code defect | A fix task. |
| Expected, but logged too loudly | A logging fix: lower the level or filter the event, and keep the real failure visible. |
| Outside outage (a provider, a registry, the host) | Wait, then check once it clears. Fix nothing in the code. |
| Needs the owner (a credential, a payment, a choice) | Ask the owner for everything. |

Pick one severity:

1. Money, data or security is wrong. It starts now, ahead of other work.
2. A journey is broken: a person cannot finish what the product is for.
3. The rest.

## 3. Reproduce

Write a failing test at the cheapest layer that sees the defect, from the event, the seed or the
sandbox. Use the event's real input, not an invented one. A defect no test can reach stays open with
what was tried.

For a regression, run `git bisect run` with that test. It names the commit and the work that made
it; the fix task links that work.

## 4. Fix the class

Name the class of the problem, not the one case, and put the fix where something enforces it: a
check, a git hook, CI or a shared library. A one-off workaround is not a fix. A defect whose class a
shared piece owns (lifekit-common, the standard's checks) is fixed there, in that repository.

## 5. Verify

- The repository's gate passes.
- The new test fails without the fix.
- The tracker issue is resolved in the deployed release, not only in the branch.
- The task closes after 7 days with no new event, or after 3 overnight passes of the seed.
- A regression reopens the work that fixed it, with the new event.

## 6. Learn

When the same class appears in two fix tasks, propose a check or a hook for it to the standard
(lifekit-hq/.github) in that task's report. Record the class name in both tasks so the second
finds the first.
