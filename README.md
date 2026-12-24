# ofantini.com

A static personal site built with Astro. Its home introduces Filipe Fantini. The
about page, opened from the `me.txt` desktop icon at `/about/`, describes his data work,
infrastructure hobby and outdoor interests, with a skills radar.
Projects shows one card per project: its summary, links, every technology of its
parts and a count of those parts, but not its articles
([ADR-0004](docs/adr/0004-projects-as-packages.md)). Articles lists every article by
project and section. The Lagom hub explains the small and medium data thesis in two
parts ([ADR-0003](docs/adr/0003-lagom-platform-and-data-projects.md)): the platform,
a map of its groups of articles, and its sources, one card per data source. The word
"project" names only the top level; inside Lagom a data source is a source
(`subprojects` in the project file). Each group and each source has a page, and each
article its own page under it. Agentic Development Patterns is a second kind of project,
a practice applied across repositories, with one list of articles
([ADR-0005](docs/adr/0005-practice-projects.md)). Kleber is a third kind, a system that runs, also
with one list of articles ([ADR-0008](docs/adr/0008-system-projects.md)). Every project page explains the project before it lists anything: its parts, why it
is built that way, where it stands and which article to start with
([ADR-0010](docs/adr/0010-project-pages-explain-first.md)). Every article shows the day it was
published and, if later, updated ([ADR-0006](docs/adr/0006-published-and-updated-dates.md)).
The USGS pipeline article records one production run; its figures are pinned to a
Lagom commit in `src/data/figures.json`. One desktop icon,
`lagom live`, opens the platform's own pages at `lagom.ofantini.com` from anywhere on the site.

## Build and preview

Use Node.js 22.12 or newer:

```sh
npm ci
npm run build
npm run preview -- --port 5000
```

The build writes only static HTML, CSS, JavaScript, fonts, SVG images and the
portrait as WebP to `dist/`.
Astro and every package version are fixed in `package-lock.json`. No analytics,
cookies, external scripts or browser downloads run in the site. An article may frame a
page of the operator's own projects, sandboxed to scripts
([ADR-0002](docs/adr/0002-frames-of-our-own-projects.md)). Fonts and diagrams
are served from the site itself. The build checks figure links, skill scores,
article project references and dates, technologies and their icons, diagram hashes, frames, copy
and the 5 KiB gzip budget for JavaScript.

Run `node tests/navigation.mjs`, `node tests/radar.mjs`, `node tests/desktop.mjs`,
`node tests/accessibility.mjs` and `node tests/contract.mjs` against the preview.
They use Chromium, Firefox and WebKit on port 5000 unless `SITE_TEST_URL` is set.
The browser tests assume that `npm run build` has run. On macOS, AirPlay Receiver can hold port
5000; the preview then starts on the next free port, so set `SITE_TEST_URL` to the
address it prints. Install the browsers once with `npx playwright install chromium firefox webkit`.

`node tests/checks.mjs` needs neither a build nor a preview. It runs each build check
against the real content (must pass) and against a bad fixture in `tests/fixtures/`
(must fail and name the defect). `check-js-budget` takes no path, so it is not covered there.

## Deployment

Cloudflare Pages builds and serves the site through its own Git integration,
not through GitHub Actions (Lagom's ADR-0039, Decision 5). When a commit lands on
`main`, Cloudflare clones the repository, runs the build, and publishes `dist/`
to its network. Nothing else runs: the site is static files.

| Setting | Value |
|---|---|
| Pages project | `ofantini`, also served at `ofantini.pages.dev` |
| Production branch | `main` |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Environment variable | `NODE_VERSION` = `22` |
| Preview branches | none: a branch is never published |
| Custom domain | `ofantini.com`, a proxied CNAME to `ofantini.pages.dev`, created by Pages |
| GitHub access | the Cloudflare app, installed on this repository only |

Previews stay off because Pages would otherwise publish every branch at a public
address before any check ([ADR-0001](docs/adr/0001-how-a-change-reaches-main.md)).
A failed Cloudflare build leaves the previous deployment online. To roll back,
revert the commit on `main` through a pull request; the project's Deployments
tab in Cloudflare can also roll back to an earlier deployment at once.

## Content and diagrams

Keep public professional information abstract: no employer, employment or other personal
dates, location, contact details or institutions. An article's published and updated days
are content, not personal data. The site shows the operator's name, a portrait and
links to the GitHub and LinkedIn profiles, at the end of the About page. The LinkedIn
profile does show an employer, dates and a location; that is accepted, and none of it
is copied onto the site. The portrait lives in `src/images/portrait.png`, 288 px square
and stripped of metadata; Astro's image service (sharp) turns it into the 72 px and
144 px WebP files the page uses; the site does not serve the PNG itself. Write clear
English without em or en dashes. Articles record decisions, mechanisms and evidence: the
operator's actions are in the passive voice ("backups were postponed"), with no first
person and no claim of personal learning, while software keeps the active voice ("Argo CD
polls Git"). A title names its subject literally, without metaphor, and the text says each
thing once.
A project is a file in `src/content/projects/` with a `kind` ([ADR-0005](docs/adr/0005-practice-projects.md), [ADR-0008](docs/adr/0008-system-projects.md)).
Lagom, `src/content/projects/lagom.json`, is a `platform` project: a title, a summary, its
`links` (a label and an `https` address each, shown under the summary on the
Projects page), the `platform` (its stack and its `groups` of articles) and the `subprojects`, one per data
source, each with a `source`, the `question` its data answers, a `status` (`live`,
`building` or `planned`), a `stack` and an optional pipeline `diagram`. Groups and
subprojects show in the order of the file. One without articles shows as "In works"
and has no page. Group and subproject ids share the address `/projects/lagom/<id>/`,
so no id may be used twice.

A `practice` project is a way of working applied across repositories, such as
`src/content/projects/agentic-patterns.json`: a title, a summary, an `intro` (one
string per paragraph), a `stack` and `appliedIn` (a label and an `https` address of each
repository's rulebook). It has a page at `/projects/<id>/` and one ordered list of
articles, each at `/projects/<id>/<slug>/`. Its id must not be a group or subproject id,
because both own a directory of articles.

To add an article, create `src/content/articles/<section>/<slug>.md`, where
`<section>` is a group or subproject id and `<slug>` becomes the last part of its URL.
Its frontmatter is `title`, `summary` (one sentence, shown in lists), `project: lagom`,
either `group` or `subproject` with `kind` (`pipeline` for loading, modelling and
publishing, `report` for what the data shows), `order` (a positive integer, its position
within the section, unique per section), `published` (the day it first went live, as
`YYYY-MM-DD`), an optional `updated` (the day its text last changed in substance, after
`published`; set it when an article is rewritten or a fact changes, not for a typo)
and `adrs`. Each source line links to a fixed commit, so an article carries no commit of
its own ([ADR-0007](docs/adr/0007-no-commit-line-on-articles.md)). Each article page
shows both days, each list shows the latest beside the title, and a project card shows
the latest change among its articles ([ADR-0006](docs/adr/0006-published-and-updated-dates.md)). Nothing else needs editing: the hub, the section page, Projects
and Articles are generated from the collections. The Astro content schema validates the
fields, and `scripts/check-projects.mjs` exits with an error if an article names a
project, group or subproject that does not exist, lacks a kind in a subproject, sits
outside its section's directory, shares an `order` with another article of its
section, lacks a real `published` day, or has an `updated` day that is not after it. Figures must cite lines in a fixed Lagom commit.

A `system` project is one piece of software that runs, such as
`src/content/projects/kleber.json`: a title, a summary, an `intro`, a `stack` and
`links` (a label and an `https` address each, shown on its card and its page). Like a
practice it has a page at `/projects/<id>/` and one ordered list of articles at
`/projects/<id>/<slug>/`, and its id must not be a group or subproject id
([ADR-0008](docs/adr/0008-system-projects.md)). Practices and systems share one loader,
`src/lib/listed.ts`, and one article layout, `src/layouts/ListedArticle.astro`.

An article of a practice or system project lives in `src/content/articles/<project>/<slug>.md`
and names neither a group nor a subproject; its other fields are those of any article.
The check refuses such an article that names a group, subproject or kind, a practice or
system id equal to a section id, and a system without a link.

Every project file, whatever its kind, has an `overview`
([ADR-0010](docs/adr/0010-project-pages-explain-first.md)), drawn by
`src/components/ProjectOverview.astro` after the introduction: `parts` (each a `name`
and the `role` it plays, in plain words), an optional `diagram` (`src` and `alt`), `why`
(the reasons and what they cost, one string per paragraph), `status` (each a `state`,
`works`, `building` or `planned`, and its `text`; never write a planned thing as built)
and `start` (the `article` to read first, a slug of the project, or `<section>/<slug>`
in Lagom, and the `reason`). The project's stack shows there, as *Built with*. A
practice or system marks the start article in its list; Lagom's hub links to it. The
check fails when `start` names no article of the project. When a project's status
changes, update its overview in the same pull request.

A stack lists technology ids from `src/data/technologies.json`, the one registry of
technologies: each has a `name` and may have a logo in `src/icons/` (`icon`), with the
logo's `iconSource` and `iconLicence`. `src/components/TechStack.astro` draws a stack as
a row of tags, each logo inlined beside its name in the text colour; it opens every
project and source presentation (the project cards, the Lagom hub, each source card,
each source page and the practice and system pages), and a new project only lists ids. The project card joins the stacks
of the platform and of every source, each technology once. The build fails on an unknown
technology, a missing logo, a logo no technology uses, or a logo without its source or
licence.

A diagram may show a technology's logo on a node that names it: add a line
`%% icon <node id> <technology id>` to its Mermaid source, which Mermaid ignores. `npm
run diagrams` (or `npm run diagrams -- <name>` for one diagram) then draws the logo as a
small badge on the node's top-left corner, inside the SVG, so the image still makes no
request (`scripts/diagram-icons.mjs`). Only rectangle and cylinder nodes of a flowchart
without subgraphs take a badge; anything else fails the render. The hash in each SVG
covers the source and the logos it uses, so changing a logo makes the diagram stale.
When an address moves, add a line to `public/_redirects` (`/old/ /new/ 301`, with and
without the final slash); Cloudflare Pages serves it as a permanent redirect, and
`tests/contract.mjs` checks that every old address is gone and every new one exists.

Mermaid sources live in `src/content/diagrams/`; their SVG images live in
`public/diagrams/`. When a diagram changes, run `npm run diagrams` locally and
commit both files. An article embeds a diagram as `![alt text](/diagrams/<name>.svg)`.
Mermaid animated edges (`A e1@--> B` with `e1@{ animate: true }`) work through CSS that
Mermaid embeds in the SVG; `npm run diagrams` adds a `prefers-reduced-motion` rule that
stops every animation, and the build fails for an SVG that has animation CSS without
it. `scripts/mermaid.json` sets the font to `arial, sans-serif`, because an SVG shown
through `<img>` gets no page fonts and the default font would be embedded in every SVG
(about 200 KB). This command downloads the pinned Mermaid CLI temporarily and
uses a local browser. The site build only checks the source hash in each SVG, so
Cloudflare Pages does not need a browser for diagrams.

## Interaction and accessibility

On screens at least 701 px wide and 560 px high, local JavaScript opens linked
pages as movable, resizable windows on one desktop. The home window is compact, up
to 720 by 480 px, because it holds only an introduction. Other pages hold more text:
loaded directly they fill the desktop up to 1100 px wide; opened from the desktop they
start at up to 960 by 600 px. New windows cascade by 32 px, leaving earlier title bars reachable. The
address bar records the front window only. Reloading or sharing that address opens that page by itself.
Every window is also a real page with its own URL; with JavaScript disabled,
ordinary links still work. Smaller screens use normal page scrolling. Reduced
motion disables window animations. Text uses solid surfaces and the browser tests
check contrast, keyboard access and horizontal overflow.

## Working on this repository

A merge to `main` publishes the site. Every change goes through a pull request
with four required checks; the rules for agents and humans are in
[`AGENTS.md`](AGENTS.md), and the reasons in
[`docs/adr/0001-how-a-change-reaches-main.md`](docs/adr/0001-how-a-change-reaches-main.md).

## License

Code is licensed under MIT ([`LICENSE`](LICENSE)). Original editorial content in
`src/content/` is licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Source excerpts and linked projects keep their own
licenses. The logos in `src/icons/` are trademarks of their owners, shown only to name
each technology (nominative use). The source file and licence of each are recorded with
its technology in `src/data/technologies.json`: nine come unchanged from
[Simple Icons](https://simpleicons.org) 16.38.0 under CC0 1.0, and the dbt and Dagster
marks come from their projects' own repositories under the Apache License 2.0, reduced to
one colour without redrawing the shape. Those two files say in a comment at their top
what was changed, as that licence asks.
