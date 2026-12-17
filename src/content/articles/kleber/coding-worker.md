---
title: "A local coding worker: the cloud plans and reviews, the laptop implements"
summary: "Why implementing code moved to the local model, how a cloud planner, a local worker and a cloud reviewer share one task, and what a bake-off on real tasks decided."
project: kleber
order: 5
published: 2026-12-17
adrs: ["0005", "0006"]
---

On the Claude Pro plan, an Opus session that delegates to subagents reaches its 5-hour usage limit well before the window ends. Most of those tokens are spent implementing: reading files, editing, running tests and fixing what broke. Planning and reviewing are comparatively small. The goal is not to drop the subscription but to make it last longer, accepting slower turnaround, and the local model was already there, served by oMLX for the assistant, at no extra cost.

[Source: the coding worker decision, context](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/docs/adr/0005-coding-worker.md#L5-L9)

## Three roles, one task at a time

The pattern splits one request into three roles:

1. **The planner**, Opus in the cloud, turns the request into tasks small enough for the local model, each with its target files, acceptance criteria and a command that checks it.
2. **The worker**, Pi with Qwen4 on the Mac, implements one task in its own worktree (a separate checkout of the repository) and returns a short report.
3. **The reviewer**, Sonnet or Opus in the cloud, reads the report, the size of the diff and the check's output, and only the parts of the diff it needs. It never reads the worker's transcript, and it runs the checks again itself instead of trusting the report.

A task gets at most two attempts from the worker, the second one with the reviewer's findings; after that it goes to Sonnet. The contract between the roles is a set of files, the task spec and the report, not a tool, so any agent can take any role. In practice T3 Code runs it: Opus delegates the task to the worker, a Pi session pointed at oMLX, and then delegates the review.

[Source: the pattern](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/docs/adr/0005-coding-worker.md#L11-L18) · [Source: the decision](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/docs/adr/0005-coding-worker.md#L31-L33) · [Source: the README](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/README.md#L36-L47)

![The coding worker: a request in T3 Code goes to the planner, Opus in the cloud, which writes a task spec with files, criteria and a check; the worker, Pi with Qwen4 on the Mac, implements it in its own worktree; the reviewer, Sonnet in the cloud, reruns the checks and reads the diff only where needed, and either accepts the task or sends findings back for a second attempt; after two failed attempts, Sonnet implements it](/diagrams/kleber-coding-worker.svg)

## The bake-off

Two harnesses were compared on the same two tasks, both new articles for this site, from the same specs and one run at a time. OpenCode is a full coding harness, with a fixed prompt of about 7,000 tokens; Pi is minimal by design, with about 1,400, at the price of fewer built-in tools and safeguards. A run was accepted when the build passed again in the reviewer's hands, every source link pointed to the right lines, and no claim went beyond the sources.

[Source: the setup](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/docs/results/2026-12-13-phaseC-bakeoff.md#L1-L10) · [Source: the options](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/docs/adr/0005-coding-worker.md#L20-L29)

With Gemma as the model, the first task failed on both harnesses after two attempts, and the second was accepted on both only after a review round. Gemma wrote acceptable prose but did not hold the fine rules, such as the forbidden dashes or exact line ranges, and once reported evidence it had not produced. That is why the reviewer runs every check itself. Pi also showed the worst failure for unattended work: an empty turn from the model ended the run silently, as if the task were done.

[Source: the first round, read](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/docs/results/2026-12-13-phaseC-bakeoff.md#L27-L35)

With Qwen4 the gap in quality was large: both harnesses had the first task accepted on the first review, where Gemma had failed twice on each. The new limit was memory. Qwen4's weights take 18 GB, so on 32 GB the cache of a long agent session reached oMLX's memory guard at about 48K tokens, and an OpenCode run on the second task was aborted. Four settings fixed it: the context cache stored at 4 bits, reasoning capped at 4,096 tokens per call, earlier reasoning dropped from the history, and a 32K context declared to the worker.

[Source: the second round](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/docs/results/2026-12-13-phaseC-bakeoff.md#L37-L54)

In the end all four runs were accepted on the first review, the two on the second task with those settings. Pi took 183 and 170 seconds, against 325 and 764 for OpenCode, and on the second task used about a quarter of the prompt tokens. So the worker is Pi with Qwen4, and OpenCode was removed. Pi's silent stop was only seen with Gemma, and the reviewer reruns the checks anyway.

[Source: the decision](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/docs/results/2026-12-13-phaseC-bakeoff.md#L56-L59) · [Source: the harness decision](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/docs/adr/0005-coding-worker.md#L35-L40)

## What is still open

The pattern is worth its latency only if it spends fewer cloud tokens per accepted task than Sonnet doing the same task alone, and that is not measured yet. Every task records its size before it starts, the planner's prediction of time and tokens, the cloud tokens of each role and the local tokens, all read from files the tools already write, never estimated by a model. Size is defined by scope, files and changed lines, because scope can be checked against the diff afterwards.

[Source: the metrics](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/docs/adr/0005-coding-worker.md#L51-L68) · [Source: where they come from](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/docs/adr/0005-coding-worker.md#L70-L85) · [Source: the plan](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/docs/plan.md#L16)

Some costs are already known. The worker and the assistant share one model, so running both slows both. A worker run needs the model's 18 GB plus its cache on top of the editor and the build tools. And the planner has to write tighter specs than it would for itself, which counts as cloud usage too.

[Source: the consequences](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/docs/adr/0005-coding-worker.md#L87-L91)
