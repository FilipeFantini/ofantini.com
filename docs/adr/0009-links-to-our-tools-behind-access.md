# ADR-0009 — The site links the operator's tools behind Cloudflare Access

- **Status:** Accepted, by the operator approving the pull request that adds it
- **Date:** 2026-12-16
- **Decided by:** the operator, on 2026-12-16: everything Lagom offers is
  reached by clicking from this site, including the tools behind Cloudflare
  Access, so nothing has to be remembered (Lagom's ADR-0063).
- **Amends:** the "Identity, and nothing else" rule of [`AGENTS.md`](../../AGENTS.md)
  §3, which allowed no host name other than `ofantini.com`.

## Context and problem

Lagom's portal is at `lagom.ofantini.com`, and its operator tools (Dagster,
Grafana) are at `ops.ofantini.com`, behind Cloudflare Access: a visitor
without the operator's login sees Access's login page and nothing else. The
rule against infrastructure host names blocked a link to them
(pull request #28), so their addresses had to be remembered.

## Decision

1. **A page may link to a host under `ofantini.com`** that serves one of the
   operator's projects or tools, including one behind Cloudflare Access. The
   link is plain: no frame, no request at runtime. The No tracking rule and
   [ADR-0002](0002-frames-of-our-own-projects.md) are unchanged.
2. **Lagom's project links** name its portal (`https://lagom.ofantini.com/`)
   and its operator tools (`https://ops.ofantini.com/`, which opens Grafana's
   page of links after the login).
3. **Still forbidden:** IP addresses, user names, and host names outside
   `ofantini.com`.

## Consequences

A visitor can see that the tools exist. Access, not the obscurity of their
address, protects them: the address was already public in Lagom's
repository. The site gains no request, cookie or script.

## Reversal

Remove the link and this exception, and restore the rule's text.
