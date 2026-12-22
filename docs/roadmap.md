# Roadmap Guide

GitHub Issues are the source of truth for PostDonate Play roadmap state. This document explains the operating model; it intentionally does not copy the current backlog.

## Browse the Roadmap

- [Now](https://github.com/digibiome/postdemonate/issues?q=is%3Aissue+is%3Aopen+milestone%3ANow) — actively committed work.
- [Next](https://github.com/digibiome/postdemonate/issues?q=is%3Aissue+is%3Aopen+milestone%3ANext) — refined work ready to be taken on.
- [Later](https://github.com/digibiome/postdemonate/issues?q=is%3Aissue+is%3Aopen+milestone%3ALater) — valid work that is not currently committed.
- [Blocked](https://github.com/digibiome/postdemonate/issues?q=is%3Aissue+is%3Aopen+label%3Astatus%3Ablocked) — work waiting on a decision, dependency, or external change.

Closed issues and merged pull requests provide the delivery history. Product capability statements belong in [Product Status](product-status.md), not in a manually maintained issue list.

## Milestones

| Milestone | Meaning                                                                    |
| --------- | -------------------------------------------------------------------------- |
| Now       | The team has actively committed to delivering or completing this work.     |
| Next      | The problem and acceptance criteria are refined enough to begin.           |
| Later     | The work is valid but still uncommitted, exploratory, or dependency-bound. |

Moving an issue between milestones is a product decision. Do not infer a milestone from recent activity alone.

## Priority

| Label         | Use when                                                                               |
| ------------- | -------------------------------------------------------------------------------------- |
| `priority:p0` | Live safety, security, data integrity, or a complete outage requires immediate action. |
| `priority:p1` | A core journey or committed near-term outcome is blocked.                              |
| `priority:p2` | The work is an important planned capability or quality improvement.                    |
| `priority:p3` | The work is polish, research, or an optional improvement.                              |

Priority describes importance within a milestone; it does not replace the milestone. An issue should have one priority label and one milestone.

## Areas and Types

Use one primary area label:

- `area:donor-experience` for donation, receipt, tracking, activation, profile, discovery, and donor-facing reports;
- `area:financial-workflow` for acknowledgement, remittance, settlement, reconciliation, ledger, and financial invariants; or
- `area:platform` for Vercel, Neon, scheduling infrastructure, CI, deployment, developer tooling, and cross-cutting runtime work.

Use the existing `enhancement`, `bug`, or `documentation` label for the work type. Add `status:blocked` only when the issue states the blocker and the condition required to unblock it.

## Product Manager Workflow

1. Search open and closed issues before creating a new one.
2. Use the roadmap proposal form and describe the user problem before proposing a solution.
3. Name the affected audience and the observable outcome.
4. Write acceptance criteria that another person can verify.
5. Apply one type, area, priority, and milestone after triage.
6. Keep acceptance criteria current when scope changes; record the decision in the issue.
7. Close only after linked evidence shows every accepted criterion is satisfied.

A junior PM should ask: “Who is unable to do what, how will we know it works, and why does it belong in Now, Next, or Later?” If those answers are missing, the issue is not ready for implementation.

## Engineer Workflow

1. Confirm the issue’s current acceptance criteria and milestone before designing a change.
2. Add implementation constraints, dependencies, risks, and the proportionate test plan.
3. Split work when one issue contains independently releasable outcomes.
4. Link the pull request with `Closes #<issue>` only when that PR satisfies the whole issue.
5. Report command results and observable behavior in the pull request.
6. Do not close an issue merely because code was merged if migrations, deployment, or live verification remain in its criteria.

## Agent Workflow

1. Read the complete issue, linked decisions, and repository instructions before changing code.
2. Search for duplicate or superseding issues; do not create a parallel roadmap record.
3. Preserve acceptance criteria and explicitly surface conflicts with the current codebase.
4. Do not change priority, milestone, scope, or issue state without user or product authority.
5. Keep unrelated cleanup out of the implementation.
6. Link exact verification evidence and distinguish current failures from baseline repository behavior.
7. Request closure only when every acceptance criterion is evidenced.

Useful read commands:

```bash
gh issue list --state open
gh issue view <number> --comments
gh issue list --milestone Now
gh issue list --label status:blocked
```

Issue creation, editing, labelling, milestone changes, and closure affect shared roadmap state. Agents must perform those writes only when explicitly authorized.

## Definition of Ready and Done

An issue is ready for `Next` when it has a clear problem, audience, observable outcome, acceptance criteria, and known dependencies. It moves to `Now` only through an explicit commitment decision.

An issue is done when:

- all accepted criteria are checked;
- the implementation or decision evidence is linked;
- required tests, migrations, deployment, and live checks are recorded; and
- remaining work is either out of scope or tracked separately.
