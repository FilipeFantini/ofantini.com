---
title: "Choosing Hermes Agent and Gemma 4 for a 32 GB laptop"
summary: "Why Hermes Agent won over the alternatives, and how a 26B model fits next to everything else on a 32 GB Mac."
project: kleber
order: 2
published: 2026-12-08
adrs: ["0004"]
---

An assistant like this one needs more than a chat window. It needs a Telegram gateway, scheduled jobs, memory that survives between conversations, skills, a way to use a ChatGPT subscription, a local OpenAI-compatible endpoint, and a Docker image for arm64 small enough for a 2 GB server. The framework was chosen against that list, and the model against the memory of the laptop.

[Source: the framework decision, requirements](https://github.com/FilipeFantini/kleber/blob/9bfc28e175578dee60d9d87a0e4a88148f90216a/docs/adr/0004-agent-framework.md#L5-L7)

## The agent: Hermes

Hermes Agent has all of the list natively. Its skills use an open format, so a `SKILL.md` skill works without conversion, and it keeps fallback, auxiliary tasks and delegation as separate settings, which is what later makes "local only" something the configuration can guarantee. The alternatives each failed on one point. OpenClaw has a bigger ecosystem, but runs on Node, is heavier, and the decision cites a security audit with hundreds of vulnerabilities and malicious skills in its marketplace. A custom agent on a framework would mean rebuilding memory, cron, the gateway and approvals, months of work to reach what Hermes already does. Open WebUI and LibreChat are good chat interfaces, but not agents.

The price is that Hermes moves very fast, with almost daily releases and some reported regressions. So the image is pinned to a version, never `latest`, and each update is deliberate, with a backup first. Leaving is meant to be cheap too: the model sits behind a standard API, the skills are in an open format, and the data lives in one directory.

[Source: the options](https://github.com/FilipeFantini/kleber/blob/9bfc28e175578dee60d9d87a0e4a88148f90216a/docs/adr/0004-agent-framework.md#L9-L16) · [Source: the decision and its mitigations](https://github.com/FilipeFantini/kleber/blob/9bfc28e175578dee60d9d87a0e4a88148f90216a/docs/adr/0004-agent-framework.md#L18-L26)

![The choice: the requirements lead to Hermes Agent, which has all of them natively and keeps its data in one directory; OpenClaw is set aside as heavier with a weak security record, a custom agent as months of rebuilding, and Open WebUI or LibreChat as chat interfaces; Hermes needs at least 64K of context, which Gemma 4 26B-A4B at 4 bits provides in 16 to 18 GB on a 32 GB Mac, served by oMLX on Metal with a prefix cache on the SSD](/diagrams/kleber-choosing-the-pieces.svg)

## The model: Gemma 4 on oMLX

Hermes needs at least 64K tokens of context, which rules out the small models that would be comfortable on a laptop. Gemma 4 26B-A4B at 4 bits is the compromise: the weights take 15.6 GB, and the cache that grows with the context stays small, because 25 of its 30 layers only look at the last 1,024 tokens. In practice the model takes 16 GB loaded and 18 GB at its peak with a 68K prompt. With oMLX's memory guard set to aggressive, it loads even with a browser and Docker open, by compressing the memory of the other apps (and if the Mac gets slow, one command unloads the model). The original target of 12 to 15 GB turned out not to be feasible with any 26B model at 4 bits, and the plan says so.

oMLX serves it on Metal, and in the first tests it handled what the agent needs: tool calls, streamed or not, images, and Portuguese. It also keeps a prefix cache on the SSD, so the agent's fixed prompt, about 10,500 tokens, is not processed again on every conversation.

[Source: the memory estimate](https://github.com/FilipeFantini/kleber/blob/9bfc28e175578dee60d9d87a0e4a88148f90216a/docs/plan.md#L26-L29) · [Source: the memory guard](https://github.com/FilipeFantini/kleber/blob/9bfc28e175578dee60d9d87a0e4a88148f90216a/docs/operations.md#L55-L59) · [Source: the measured memory](https://github.com/FilipeFantini/kleber/blob/9bfc28e175578dee60d9d87a0e4a88148f90216a/docs/results/2026-12-06-phase1-omlx.md#L7-L27) · [Source: the cached prompt](https://github.com/FilipeFantini/kleber/blob/9bfc28e175578dee60d9d87a0e4a88148f90216a/docs/results/2026-12-06-phase2-hermes.md#L15-L23)
