---
title: "Local by default: when the cloud may answer"
summary: "The routing rules between the local model and a cloud model, why a missing credential guarantees more than an instruction, and which parts are still a draft."
project: kleber
order: 4
published: 2026-12-08
updated: 2026-12-17
adrs: ["0002", "0003", "0005"]
---

If every request went to the cloud, using ChatGPT directly would be enough, and this project would not need to exist. So the goal is stated plainly: use the local model as much as possible, treat every trip to the cloud as a justified exception, and measure success as the share of requests answered on the Mac.

[Source: the routing principles](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/docs/adr/0003-routing-privacy.md#L5-L8) · [Source: the cloud decision](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/docs/adr/0002-cloud-provider.md#L5-L9)

## The cloud is a subscription, not an API

The cloud comes in through a ChatGPT subscription that would be paid for anyway, using Hermes' own provider for it, with no paid API and no extra credits. The plan moved to ChatGPT Go, whose Codex quota is much smaller, and that only reinforces the rule: the cloud is the backup, not the engine. The login for it is postponed, so that the current phase exercises the local model alone.

[Source: the subscription](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/docs/adr/0002-cloud-provider.md#L5-L9) · [Source: the move to Go](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/docs/adr/0002-cloud-provider.md#L18-L24) · [Source: the plan](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/docs/plan.md#L11)

## Four rules

1. **Local by default.** With the Mac available, the local model answers everything that is not explicitly escalated, and the local options come first: turning thinking on, a better prompt or skill, more context.
2. **Escalation is explicit, never silent.** Falling back because something is down is different from escalating for quality. A failure of oMLX never sends data to the cloud unless the policy allows it.
3. **No cloud router.** Letting a cloud model decide where each request goes was rejected: it costs quota and latency and, on top of that, sends the content out just to decide where it should go.
4. **Native mechanisms first.** Hermes already has a manual switch, delegation, fallback and per-task settings, so custom code comes last.

[Source: the principles](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/docs/adr/0003-routing-privacy.md#L5-L23)

![Routing: a request is answered by the local model on the Mac unless it was escalated on purpose, through /model or a delegated task, which is logged and goes to the cloud model through the subscription; if oMLX fails or the Mac is down the result is a visible error, since no cloud fallback is configured; a proposed local-only profile holds no cloud credential, so it has nothing to escalate with](/diagrams/kleber-local-by-default.svg)

## A guarantee from configuration, not from the prompt

The configuration in use sets no cloud fallback, so with the Mac down the error is visible and nothing leaks. Vision and context compression, two tasks Hermes can send to other models, are pinned to the main model. Image generation and text to speech are turned off, because both would send data to cloud services.

The proposed "local only" mode goes one step further: a Hermes profile with every fallback empty, every auxiliary task pinned to oMLX, and no cloud credential at all. The guarantee comes from the missing credential, not from an instruction to the model. A model can ignore an instruction, but it cannot use a credential that is not there.

[Source: the configuration in use](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/config/hermes/config.yaml.tmpl#L11-L42) · [Source: the toolsets turned off](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/docs/results/2026-12-06-phase2-hermes.md#L27-L30) · [Source: the proposed modes](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/docs/adr/0003-routing-privacy.md#L25-L34)

## The coding worker, the other way round

The coding worker, added later, turns the proportion around on purpose. There the cloud is part of the design: Opus plans and Sonnet reviews, while the local model does the implementation, which is where most of the tokens go. The goal is not privacy but making a subscription last longer, so the rule for it is a measurement, not a principle: if the pattern does not spend fewer cloud tokens per accepted task than Sonnet alone, it is not worth its latency.

[Source: the coding worker's context](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/docs/adr/0005-coding-worker.md#L5-L9) · [Source: its baseline](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/docs/adr/0005-coding-worker.md#L85)

## What is still open

The routing decision is a draft, to be closed in a later phase. It is not yet known whether Hermes profiles share memory and skills; if they do not, "local only" becomes a separate agent. And the server phase brings its own case: with the Mac asleep, the cloud would answer to keep the agent reachable, except for content marked as local only, which would be refused or kept until the Mac is back.

[Source: the draft status and the open question](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/docs/adr/0003-routing-privacy.md#L1-L9) · [Source: the modes, open question](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/docs/adr/0003-routing-privacy.md#L34)
