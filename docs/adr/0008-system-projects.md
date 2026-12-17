# ADR-0008 — A third kind of project: a system that runs

- **Status:** Accepted, by the operator approving the pull request that adds it
- **Amended by:** [ADR-0010](0010-project-pages-explain-first.md): a system's page now shows its status, in its overview
- **Date:** 2026-12-08
- **Decided by:** the operator, on 2026-12-08: Kleber, a personal assistant
  that runs on the operator's laptop, joins the site as a project of a new
  kind, `system`, with articles on the value of the project and its line of
  thought rather than on its measurements, each illustrated with a diagram in
  the site's theme, and its stack shown with logos wherever one exists.
- **Builds on:** [ADR-0005](0005-practice-projects.md), whose consequences
  say that a project which is neither a platform nor a practice needs a new
  kind.

## Context and problem

The site knows two kinds of project. A `platform` (Lagom) has groups and data
sources; a `practice` (Agentic Development Patterns) is a way of working with
the repositories that apply it. Kleber is neither: it is one piece of software
with its own repository, no data sources, and nothing applied elsewhere. Forcing
it into `practice` would show an "Applied in" list that means nothing for it.

## Requirements and constraints

- The new project reads as what it is, with a link to its own repository.
- Lagom's and the practice's files, addresses and checks keep working unchanged.
- A wrong reference still fails the build.
- No new route family: the change stays small.

## Decision

1. **A project may have the kind `system`:** a title, a summary, an `intro`
   (one string per paragraph), a `stack`, and `links` (a label and an `https`
   address each), shown on its card and its page. The content schema gains a
   third member of its union, and `scripts/check-projects.mjs` refuses a system
   without a link.
2. **A system has one ordered list of articles,** exactly like a practice: its
   page is `/projects/<id>/`, each article `/projects/<id>/<slug>/`, from the
   files in `src/content/articles/<id>/`. Its articles name no group or
   subproject, and its id may not be a section id. Practices and systems share
   one loader (`src/lib/listed.ts`), one pair of routes and one article layout
   (`src/layouts/ListedArticle.astro`); only the project page differs
   (`src/content/Practice.astro` or `src/content/System.astro`).
3. **Kleber is the first system,** with four articles on how it is put
   together, how its parts were chosen, its isolation, and its routing between
   the local model and the cloud. Each source line is a
   permalink at a fixed Kleber commit (ADR-0007). Docker, Telegram and uv take
   their Simple Icons logos, oMLX its own mark from its repository; Hermes
   Agent and Gemma are named without a logo, as ADR-0003 asks when neither
   Simple Icons nor the project's repository has a usable one.

## Consequences

**Positive.** A second system is one more JSON file and a directory of
articles. The practice and the system share their code, so a fix to one list
of articles fixes both.

**Negative.** Three kinds now exist, and the route `/projects/<id>/` picks the
page by kind. A system has no status or phases on the site; those stay in its
repository, where they change.

## Reversal

Delete `src/content/projects/kleber.json`, its articles and diagrams, the
`system` member of the schema, its branch in the check, the contract test and
the Projects page, and `src/content/System.astro`. `src/lib/listed.ts` and
`src/layouts/ListedArticle.astro` may stay, since practices use them too.
