---
title: "One Dagster, and a merge that reaches production"
summary: "How a change reached production through staging, why staging was retired, and how a merge now deploys its own image, with what catches a defect before it."
project: lagom
group: orchestration
order: 1
published: 2026-11-09
updated: 2026-12-17
adrs: ["0007", "0015", "0026", "0060"]
---

A pipeline needs an orchestrator to schedule it, show what happened and keep its history. It also needs a way to try a change before the change can hurt real data, and for a while that way was a second environment, staging. This is the account of both: the one Dagster that runs today, and how a change reaches it.

## Dagster: what stays up and what runs

**Dagster** is the orchestrator: it holds the schedules, starts runs and records their history in a `dagster` database in Postgres. Three Pods (the smallest unit Kubernetes runs) stay up: the webserver, which is the UI; the daemon, which evaluates schedules and sensors and starts queued runs; and the code server, which loads the code and answers the other two. Each run gets its own Kubernetes Job, deleted an hour after it ends, and only one run happens at a time, of any job, because the memory budget counts one.

[Source: Dagster's deployment](https://github.com/FilipeFantini/lagom/blob/736618f60d91727d53460ee20a970f96eab5ed5a/docs/platform.md#L151-L172)

## How a change reached production through staging

Until 2026-12-13 there were two Dagsters, one per environment, each in its own namespace (a walled-off area of Kubernetes) with its own Postgres. A shared one would have saved memory, but each run writes straight to Dagster's metadata database, so a staging run could have written into prod's history.

A change took three pull requests: the code, then a pin of the image's **digest** (the hash that names one exact image) in staging, then the same digest in prod. A CI check refused a prod digest that staging had not pinned first, which proved "pinned first", not "ran successfully", so the staging run was confirmed by hand in between.

[Source: the Dagster decision, alternatives](https://github.com/FilipeFantini/lagom/blob/c98710575c9fb5bc76463aa01750df27e9158019/docs/adr/0026-dagster-one-instance-per-environment.md#L28-L43) · [Source: the image decision](https://github.com/FilipeFantini/lagom/blob/c98710575c9fb5bc76463aa01750df27e9158019/docs/adr/0015-images-on-ghcr.md#L54-L72) · [Source: the image decision, note](https://github.com/FilipeFantini/lagom/blob/c98710575c9fb5bc76463aa01750df27e9158019/docs/adr/0015-images-on-ghcr.md#L126-L131)

It paid off early. In staging's first week 372 of 373 runs succeeded, and staging caught a wrong memory plan, a run measured at about 700 MiB against a budget of 250 to 300, before production. Later defects were found there first too: Dagster's database driver on its first tick, a role's connection limit on the first render, the upload part size on the lake's compaction.

[Source: roadmap](https://github.com/FilipeFantini/lagom/blob/c98710575c9fb5bc76463aa01750df27e9158019/docs/roadmap.md#L252-L256) · [Source: the Dagster decision, note](https://github.com/FilipeFantini/lagom/blob/c98710575c9fb5bc76463aa01750df27e9158019/docs/adr/0026-dagster-one-instance-per-environment.md#L116-L131) · [Source: what staging caught](https://github.com/FilipeFantini/lagom/blob/736618f60d91727d53460ee20a970f96eab5ed5a/docs/adr/0060-one-environment-merge-to-prod.md#L44-L62)

## Why staging was retired

Staging held 1,708 MiB of the node's memory requests, more than a third of what the budget counted, and the new monitoring stack needed room. It also cost time: three pull requests per change, and during the Open-Meteo work a week between a merge and its arrival in production was common.

Two middle grounds were rejected. A staging switched on only when needed still keeps its namespace, buckets and secrets to maintain, and its memory has to be free whenever it is on, so it cannot be given to anything resident. A smaller staging cannot run a real run, which is exactly what it was for.

[Source: the decision, context](https://github.com/FilipeFantini/lagom/blob/736618f60d91727d53460ee20a970f96eab5ed5a/docs/adr/0060-one-environment-merge-to-prod.md#L30-L43) · [Source: the alternatives](https://github.com/FilipeFantini/lagom/blob/736618f60d91727d53460ee20a970f96eab5ed5a/docs/adr/0060-one-environment-merge-to-prod.md#L74-L91)

## How a change reaches production now

A merged change to the code builds the image, tests it, scans it and publishes it. The same workflow then writes its `<commit>@<digest>` into prod's values file and pushes that one-line commit to `main`, and Argo CD rolls the code server onto it. To get past `main`'s rules, the job pushes with a deploy key that the ruleset lets through, kept as a secret only jobs on `main` can read. It never pins an older commit than the one prod has, and runs one deploy at a time.

[Source: decision 4](https://github.com/FilipeFantini/lagom/blob/736618f60d91727d53460ee20a970f96eab5ed5a/docs/adr/0060-one-environment-merge-to-prod.md#L117-L144) · [Source: the runbook](https://github.com/FilipeFantini/lagom/blob/736618f60d91727d53460ee20a970f96eab5ed5a/docs/runbook.md#L296-L307)

![Flowchart: a pull request passes CI, with tests, the image's build and smoke test, dbt build on a fixture lake and the reports against fixture gold; the merge to main builds, scans and publishes the image; the deploy job pins its digest in prod's values with a deploy key; Argo CD rolls prod's Dagster onto it. The developer's laptop builds the models on a local DuckLake, with no cluster and no credential.](/diagrams/orchestration-merge-to-production.svg)

So the gate before production is CI on every pull request: tests and types, the image's build and smoke test, `dbt build` on a fixture lake with its data tests and reconciliations, the reports rendered against fixture data, the secret scan and the vulnerability scans. Development lost its staging database too: the models now build on a local DuckLake, a catalog file and a data directory, with no cluster, no cloud storage and no credential.

[Source: environments](https://github.com/FilipeFantini/lagom/blob/736618f60d91727d53460ee20a970f96eab5ed5a/docs/platform.md#L238-L257) · [Source: local development](https://github.com/FilipeFantini/lagom/blob/736618f60d91727d53460ee20a970f96eab5ed5a/CONTRIBUTING.md#L33-L42)

## The trade-off

A change that passes the fixtures but breaks on real data now reaches production: a column the source changes, a run that needs more memory on real volumes, a credential that only the cluster has. What limits the damage: a rollback is a pull request that pins the previous digest; every load merges or replaces on its key, so running a job again after the fix gives the same rows, not duplicates; prod's Postgres is backed up; and DuckLake keeps 7 days of snapshots.

[Source: the consequences](https://github.com/FilipeFantini/lagom/blob/736618f60d91727d53460ee20a970f96eab5ed5a/docs/adr/0060-one-environment-merge-to-prod.md#L160-L176)

Whether prod's alarm will find what staging used to find is not verified yet. Staging comes back if a change that passed CI breaks production in a way the fixtures could not show, more than once, or with a real client. The deploy key is a new risk too: whoever holds it could push to `main` unreviewed, and Argo CD would apply it. Revoking it stops the automation, not delivery, since a pin by pull request still works.

[Source: the unverified part](https://github.com/FilipeFantini/lagom/blob/736618f60d91727d53460ee20a970f96eab5ed5a/docs/adr/0060-one-environment-merge-to-prod.md#L188-L191) · [Source: when staging returns](https://github.com/FilipeFantini/lagom/blob/736618f60d91727d53460ee20a970f96eab5ed5a/docs/platform.md#L431) · [Source: the deploy key](https://github.com/FilipeFantini/lagom/blob/736618f60d91727d53460ee20a970f96eab5ed5a/docs/adr/0060-one-environment-merge-to-prod.md#L177-L181)
