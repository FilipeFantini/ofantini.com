# ADR-0011 — The reviewer runs on Dependabot's pull requests

- **Status:** Accepted, by the operator approving the pull request that adds it
- **Date:** 2026-12-17
- **Decided by:** the operator, on 2026-12-17: Dependabot's pull request #30
  (vite 8.3.6 to 8.4.4) failed `agent review`; the fix is the one Lagom
  already applied in its
  [ADR-0049](https://github.com/FilipeFantini/lagom/blob/main/docs/adr/0049-the-reviewer-runs-on-dependabots-pull-requests.md).
- **Amends:** [ADR-0001](0001-how-a-change-reaches-main.md), whose reviewer
  ran only on pull requests a person started.

## Context and problem

`agent review` failed on #30 in under a second, before any review, with the
action's own error:

> Workflow initiated by non-human actor: dependabot (type: Bot). Add bot to
> allowed_bots list or use '*' to allow all bots.

`anthropics/claude-code-action` refuses to run when the account that
triggered the workflow is not a human, unless that account is in its
`allowed_bots` input. The token is not the problem: a `pull_request_target`
run into `main` gets the repository's secrets whoever triggered it. The
other required checks, `build and test`, `secret scan` and
`guardrail approval`, passed. Since `agent review` is required, no
Dependabot pull request could merge.

## Decision

`agent-review.yml` passes `allowed_bots: "dependabot[bot]"` to the action.
Only Dependabot is added, not `*`. The account that triggered a run is set by
GitHub, so a pull request cannot claim to be Dependabot's.

## Consequences

- A Dependabot pull request gets a verdict and, when it touches no guarded
  path, merges like an agent's. A bump of an action touches `.github/` and
  waits for the operator.
- **The reviewer reads text a dependency's maintainer wrote.** Dependabot's
  descriptions quote upstream release notes. They reach the reviewer as data,
  like any pull request's description, and the reviewer has read-only tools;
  nothing from the pull request is executed in the job.

## Reversal

Remove the `allowed_bots` line. Dependabot's pull requests then fail
`agent review` again and need to be closed or merged by hand.
