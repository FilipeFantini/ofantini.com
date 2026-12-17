---
title: "Choosing Hermes Agent and a local model for a 32 GB laptop"
summary: "Why Hermes Agent won over the alternatives, why Gemma 4 was the first model, and why Qwen4 replaced it after a bake-off on real coding tasks."
project: kleber
order: 2
published: 2026-12-08
updated: 2026-12-17
adrs: ["0004", "0006"]
---

An assistant like this one needs more than a chat window. It needs a Telegram gateway, scheduled jobs, memory that survives between conversations, skills, a way to use a ChatGPT subscription, a local OpenAI-compatible endpoint, and a Docker image for arm64 small enough for a 2 GB server. The framework was chosen against that list, and the model against the memory of the laptop.

[Source: the framework decision, requirements](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/docs/adr/0004-agent-framework.md#L5-L7)

## The agent: Hermes

Hermes Agent has all of the list natively. Its skills use an open format, so a `SKILL.md` skill works without conversion, and it keeps fallback, auxiliary tasks and delegation as separate settings, which is what later makes "local only" something the configuration can guarantee. The alternatives each failed on one point. OpenClaw has a bigger ecosystem, but runs on Node, is heavier, and the decision cites a security audit with hundreds of vulnerabilities and malicious skills in its marketplace. A custom agent on a framework would mean rebuilding memory, cron, the gateway and approvals, months of work to reach what Hermes already does. Open WebUI and LibreChat are good chat interfaces, but not agents.

The price is that Hermes moves very fast, with almost daily releases and some reported regressions. So the image is pinned to a version, never `latest`, and each update is deliberate, with a backup first. Leaving is meant to be cheap too: the model sits behind a standard API, the skills are in an open format, and the data lives in one directory.

[Source: the options](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/docs/adr/0004-agent-framework.md#L9-L16) · [Source: the decision and its mitigations](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/docs/adr/0004-agent-framework.md#L18-L26)

![The choice: the requirements lead to Hermes Agent, which has all of them natively and keeps its data in one directory; OpenClaw is set aside as heavier with a weak security record, a custom agent as months of rebuilding, and Open WebUI or LibreChat as chat interfaces; Hermes needs at least 64K of context, which Gemma 4 26B-A4B gave in 16 to 18 GB until the coding bake-off replaced it with Qwen4-35B-A3B, about 18 GB, served by oMLX on Metal with a prefix cache on the SSD](/diagrams/kleber-choosing-the-pieces.svg)

## The first model: Gemma 4

Hermes needs at least 64K tokens of context, which rules out the small models that would be comfortable on a laptop. Gemma 4 26B-A4B at 4 bits was the first compromise: the weights took 15.6 GB, and the cache that grows with the context stayed small, because 25 of its 30 layers only look at the last 1,024 tokens. In practice it took 16 GB loaded and 18 GB at its peak with a 68K prompt, and it handled what the agent needs: tool calls, streamed or not, images, and Portuguese. The original target of 12 to 15 GB turned out not to be feasible with any 26B model at 4 bits, and the plan says so.

[Source: the memory estimate](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/docs/plan.md#L27-L30) · [Source: the measured memory](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/docs/results/2026-12-06-phase1-omlx.md#L7-L27)

## The model today: Qwen4-35B-A3B

The coding worker, described in the last article of this list, compared Gemma with Qwen4-35B-A3B on the same real tasks. Gemma had none of four runs accepted on the first review; Qwen4 had four of four, and generated about twice as fast, 40 to 55 tokens per second against 17 to 30.

Keeping both was considered: Gemma for the assistant, Qwen4 for code. The problem is that the two do not fit in memory together, so the assistant and the worker could never run at the same time, and every switch would be a reload. So Qwen4 now serves both. Before Gemma was deleted, the assistant's own tests were run again on Qwen4 and passed: a chat in Portuguese, a tool call that reads a file, an invoice read from an image, preferences recalled across sessions, and a reminder.

[Source: the model decision, context](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/docs/adr/0006-local-model-qwen4.md#L5-L9) · [Source: its options and decision](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/docs/adr/0006-local-model-qwen4.md#L11-L21) · [Source: the assistant's tests on Qwen4](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/docs/results/2026-12-13-hermes-qwen4.md#L5-L13)

It is not free. Qwen4 takes 18 GB loaded, 2 GB more than Gemma, and up to about 21 GB with a very long prompt, and that only holds with a set of memory settings: the context cache stored at 4 bits, a cap of 4,096 tokens of reasoning per call, earlier reasoning dropped from the history, and a smaller context declared to the coding worker. Without them, a long coding session was aborted by oMLX's memory guard at about 48K tokens. Its tokenizer is also Python code shipped with the model, so loading it means trusting that code: its four files were checked to be byte-identical to the official Qwen repository, and a new revision is not pulled without repeating the check.

[Source: the model decision, consequences](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/docs/adr/0006-local-model-qwen4.md#L23-L29) · [Source: the memory settings](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/docs/adr/0005-coding-worker.md#L40) · [Source: the operations guide](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/docs/operations.md#L81)

## How it is served

oMLX serves the model on Metal. With its memory guard set to aggressive, the model loads even with a browser and Docker open, by compressing the memory of the other apps, and if the Mac gets slow one command unloads it. oMLX also keeps a prefix cache on the SSD, so the agent's fixed prompt, about 10,700 tokens, is not processed again on every conversation: with the model preloaded, the first answer arrives in about 10 seconds.

[Source: what to expect](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/docs/operations.md#L64-L68) · [Source: the fixed prompt](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/docs/results/2026-12-13-hermes-qwen4.md#L15-L20)
