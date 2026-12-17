---
title: "Alerting on pipeline failures and a silent platform"
summary: "How a failed run reaches Telegram with its error, how a rule that always fires turns the platform's silence into an e-mail, and why that replaced one heartbeat for everything."
project: lagom
group: orchestration
order: 2
published: 2026-11-09
updated: 2026-12-17
adrs: ["0018", "0033", "0061", "0062"]
---

On 2026-10-27 the earthquake pipeline failed in staging and production for about 90 minutes: three events arrived with their status in capitals, and a test stopped every run. No alert was sent, and the failure was found only by chance. Failing loudly helps only if the noise reaches a person, and a pipeline that never starts says nothing at all.

[Source: the heartbeat decision](https://github.com/FilipeFantini/lagom/blob/c98710575c9fb5bc76463aa01750df27e9158019/docs/adr/0018-pipeline-heartbeat.md#L9-L21)

## Two kinds of failure

A failed run can report itself at once, with its error. A node or a cluster that is down can report nothing, so something outside it has to notice the silence. The alerting is built around that difference.

[Source: the alerts decision](https://github.com/FilipeFantini/lagom/blob/c98710575c9fb5bc76463aa01750df27e9158019/docs/adr/0033-dagster-alerts-through-healthchecks.md#L31-L39)

## How it works

**A failed run goes to Telegram.** Dagster's failure sensor, a watcher on run events, sends the job, the run ID and the error, with secrets redacted and cut to Telegram's limit, to the operator's chat at once. Once a day another sensor sends a summary: each job's successes and failures in the last 24 hours and its last success, with any job that had no success named first.

[Source: decisions 3 and 4](https://github.com/FilipeFantini/lagom/blob/736618f60d91727d53460ee20a970f96eab5ed5a/docs/adr/0062-healthchecks-watches-the-platform-and-pipelines-report-to-telegram.md#L66-L72)

**The infrastructure alerts in the same chat.** Grafana evaluates its rules every minute against VictoriaMetrics, the database that collects the node's metrics: memory running low, a full disk, a container killed for memory, a Pod restarting over and over, an Argo CD application out of sync, Postgres down. A rule that fires sends one message, another when it resolves, and repeats every 4 hours while it lasts.

[Source: alerting](https://github.com/FilipeFantini/lagom/blob/736618f60d91727d53460ee20a970f96eab5ed5a/docs/platform.md#L199-L210) · [Source: what alerts](https://github.com/FilipeFantini/lagom/blob/736618f60d91727d53460ee20a970f96eab5ed5a/docs/adr/0061-alerts-from-grafana-to-telegram.md#L124-L130)

**The platform's silence becomes an e-mail.** The server accepts no inbound connection, so an outside monitor has nothing to probe; the platform reports in instead. Grafana has a Watchdog rule that always fires, and its notification is a ping to Healthchecks.io every 5 minutes. When the node, the cluster, Grafana or VictoriaMetrics stops, the pings stop, and Healthchecks.io e-mails the operator. In other words, the alarm proves that the alert path itself works, not only that the server is on.

[Source: from outside the node](https://github.com/FilipeFantini/lagom/blob/736618f60d91727d53460ee20a970f96eab5ed5a/docs/platform.md#L212-L217) · [Source: the Watchdog](https://github.com/FilipeFantini/lagom/blob/736618f60d91727d53460ee20a970f96eab5ed5a/docs/adr/0062-healthchecks-watches-the-platform-and-pipelines-report-to-telegram.md#L56-L65)

![Sequence diagram: Grafana's Watchdog pings Healthchecks.io every 5 minutes; when the node stops, the pings stop and Healthchecks.io e-mails the operator; when a run fails, Dagster sends the job, the run ID and the error to Telegram at once; once a day Dagster sends a summary of every job's runs; infrastructure rules in Grafana send their alerts to the same chat.](/diagrams/orchestration-alerts.svg)

## How it got here

The first heartbeat was a ping from the scheduled jobs that ran the pipeline. When Dagster took over, two of its sensors called Healthchecks.io: a ping after each successful `usgs` run, and the check's `/fail` endpoint for any failed run. That held while there was one job. With more jobs, every failure went to the one check named after `usgs`, so the e-mail named the wrong job, and a later `usgs` success cleared another job's failure.

One check per job was proposed and rejected, because every new job would need a check created by hand. Pipeline news moved to the chat where Grafana already sent the infrastructure alerts, and Healthchecks.io was left with one job: noticing that the platform went silent.

[Source: the alerts decision](https://github.com/FilipeFantini/lagom/blob/c98710575c9fb5bc76463aa01750df27e9158019/docs/adr/0033-dagster-alerts-through-healthchecks.md#L73-L87) · [Source: the change, context](https://github.com/FilipeFantini/lagom/blob/736618f60d91727d53460ee20a970f96eab5ed5a/docs/adr/0062-healthchecks-watches-the-platform-and-pipelines-report-to-telegram.md#L22-L30) · [Source: its alternatives](https://github.com/FilipeFantini/lagom/blob/736618f60d91727d53460ee20a970f96eab5ed5a/docs/adr/0062-healthchecks-watches-the-platform-and-pipelines-report-to-telegram.md#L42-L52)

## The trade-off

Adding a project or a job now needs nothing outside Git, and the e-mail means one thing. The costs: the bot's token lives in two namespaces, so a leak lets someone post as the bot until it is revoked; a job that silently stops being scheduled, without failing, shows only in the daily summary, up to a day late; and Grafana is on the alarm's path, which is exactly why the Watchdog goes through it. Healthchecks.io is still a third party: if it is down, the silence alarm is gone. Its code is open source, so self-hosting it off the node remains the exit.

[Source: the consequences](https://github.com/FilipeFantini/lagom/blob/736618f60d91727d53460ee20a970f96eab5ed5a/docs/adr/0062-healthchecks-watches-the-platform-and-pipelines-report-to-telegram.md#L78-L91) · [Source: Grafana on the path](https://github.com/FilipeFantini/lagom/blob/736618f60d91727d53460ee20a970f96eab5ed5a/docs/adr/0061-alerts-from-grafana-to-telegram.md#L185-L189) · [Source: the heartbeat decision, consequences](https://github.com/FilipeFantini/lagom/blob/c98710575c9fb5bc76463aa01750df27e9158019/docs/adr/0018-pipeline-heartbeat.md#L101-L108)
