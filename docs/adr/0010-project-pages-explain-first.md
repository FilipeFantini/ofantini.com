# ADR-0010 — Project pages explain the project before they list anything

- **Status:** Accepted, by the operator approving the pull request that adds it
- **Date:** 2026-12-17
- **Decided by:** the operator, on 2026-12-17: entering a project page had a
  slight friction, while the home works. Project pages follow editorial
  guidelines given in the same conversation: the reader understands the system
  before being asked to understand how it was engineered, in layers (one
  minute, then the model, then the articles), with what works kept apart from
  what is being built or planned.
- **Amends:** [ADR-0008](0008-system-projects.md), whose consequences say a
  system shows no status or phases on the site.

## Context and problem

A project page opened with a large title, one or two paragraphs that named
tools before saying what they were for, a row of technology tags and then the
list of articles. Lagom's hub went from its introduction straight to a map of
article groups. A reader who did not know the project had no place that said
what its parts do, why it is built this way, whether it runs, and where to
start reading.

## Requirements and constraints

- The same layers on every project page, whatever its kind.
- Status kept honest: what works, what is in progress and what is planned are
  labelled apart, and nothing planned reads as built.
- A start that leads nowhere fails the build.
- No new route, no script, nothing that changes the JavaScript budget.

## Decision

1. **Every project file has an `overview`:** its `parts` (a name and the job
   it does in plain words), an optional `diagram`, `why` (the reasons and what
   they cost, one string per paragraph), `status` (each item `works`,
   `building` or `planned`, with its text) and `start` (the article to read
   first, with a reason). The content schema requires it for all three kinds.
2. **`src/components/ProjectOverview.astro` draws it** after the introduction,
   in four sections: *How it works* (with the technologies, as *Built with*),
   *Why this way, and what it costs*, *Where it stands* and *Start here*. The
   technologies leave the introduction.
3. **The start article is marked in the list** of a practice or a system, with
   no second link on the page; Lagom's hub, which lists sections rather than
   articles, links to it. `scripts/check-projects.mjs` fails when `start`
   names no article of the project, with a fixture that proves it; the
   contract test checks the sections and the mark on every project page.
4. **Copy for the first layer explains before it names:** the introduction
   says what the project is and what problem it answers; a technology appears
   with its job.

## Consequences

**Positive.** A reader gets the whole project in one screen or two before any
article, and the same order on every page. A new project fills the same fields.

**Negative.** Status now lives in two places, the project's repository and its
file here, so it can go stale; it is kept coarse, and a change to a project
that alters its status updates the file in the same pull request as its
articles. Pages are longer before the list of articles.

## Reversal

Remove `overview` from the schema, the check, the fixtures and the three
project files, delete `ProjectOverview.astro` and `src/lib/start.ts`, drop the
`start` prop of `ArticleList.astro`, and put the stack back in the
introductions.
