---
title: "How Kleber is put together: an agent, a local model and Telegram"
summary: "The three parts of a personal assistant that runs on a laptop, why each one sits where it does, and what it already does from the phone."
project: kleber
order: 1
published: 2026-12-08
adrs: ["0001", "0004"]
---

Kleber is a personal assistant that answers on Telegram, remembers preferences across conversations, reads PDFs and images, and sets reminders. The difference from the usual assistant is where it runs: on a Mac laptop with 32 GB, which is also the everyday computer. So the assistant shares memory and battery with everything else on the machine, and most of the decisions in this project come from that constraint.

[Source: the deployment decision, context](https://github.com/FilipeFantini/kleber/blob/1c4244704bc16f32753a5bcc9183bb19bdb30ab8/docs/adr/0001-deployment.md#L5-L11) · [Source: the README](https://github.com/FilipeFantini/kleber/blob/1c4244704bc16f32753a5bcc9183bb19bdb30ab8/README.md#L1-L7) · [Source: what the agent passed](https://github.com/FilipeFantini/kleber/blob/1c4244704bc16f32753a5bcc9183bb19bdb30ab8/docs/results/2026-12-06-phase2-hermes.md#L5-L13) · [Source: the plan](https://github.com/FilipeFantini/kleber/blob/1c4244704bc16f32753a5bcc9183bb19bdb30ab8/docs/plan.md#L12)

## Three parts, each where it fits

**Hermes Agent** is the agent: it holds the memory, the skills, the scheduled jobs and the tools, and it talks to Telegram. It runs in a Docker container, so none of its Python, Node or Chromium ends up on the Mac, and its tools only see what is mounted into the container.

**oMLX** serves the model, Gemma 4 26B-A4B at 4 bits, through an OpenAI-compatible API. It runs natively and not in Docker, because the model needs Metal and the Mac's unified memory. The server listens on loopback only, which means only programs on the Mac itself can reach it.

**Telegram** is the way in from the phone. The agent uses long-polling, that is, it keeps asking Telegram for new messages instead of waiting for Telegram to call it. Every connection goes out from the Mac, so there is no port to open and nothing to expose publicly.

[Source: why Hermes runs in Docker](https://github.com/FilipeFantini/kleber/blob/1c4244704bc16f32753a5bcc9183bb19bdb30ab8/README.md#L25-L31) · [Source: the container, without published ports](https://github.com/FilipeFantini/kleber/blob/1c4244704bc16f32753a5bcc9183bb19bdb30ab8/deploy/mac/compose.yaml#L5-L24) · [Source: oMLX on loopback](https://github.com/FilipeFantini/kleber/blob/1c4244704bc16f32753a5bcc9183bb19bdb30ab8/scripts/omlx-run.sh#L1-L15)

![Architecture: Telegram on the phone sends a message to Telegram's servers, which hold it while the Mac is off; Hermes Agent, in a Docker container, fetches it with outbound long-polling and asks oMLX, which runs Gemma on the Mac's GPU and listens on loopback only; a read-only inbox folder is the only Mac folder the agent sees; a cloud model through a ChatGPT subscription is a planned backup whose login is postponed](/diagrams/kleber-architecture.svg)

## On when needed, off when not

Nothing starts on login. `kleber on`, a small command that works from any folder, opens Docker Desktop if it is not running, starts oMLX and the agent, and preloads the model; `kleber off` stops both and gives the memory back. So after a reboot, one command is all it takes. The reason is simple: the Mac is also used for work that has nothing to do with the project, and a model that takes 16 GB should not sit there by default. A message sent while everything is off is not lost, because Telegram keeps it for up to 24 hours and the agent answers it on the next `kleber on`.

[Source: the manual on and off](https://github.com/FilipeFantini/kleber/blob/1c4244704bc16f32753a5bcc9183bb19bdb30ab8/docs/adr/0001-deployment.md#L39-L41) · [Source: the operations guide](https://github.com/FilipeFantini/kleber/blob/1c4244704bc16f32753a5bcc9183bb19bdb30ab8/docs/operations.md#L5-L24) · [Source: the kleber command](https://github.com/FilipeFantini/kleber/blob/1c4244704bc16f32753a5bcc9183bb19bdb30ab8/scripts/kleber#L1-L11)

## Built in phases, each with a gate

The work is split into phases, and each one ends at a gate with a measurable criterion, recorded in the repository. The model on the Mac and the agent in Docker are done. Telegram is live, with threads and PDFs working, while images sent from the phone are still pending. The cloud login, the routing modes, web search and read-only access to mail and calendar come next.

[Source: the plan](https://github.com/FilipeFantini/kleber/blob/1c4244704bc16f32753a5bcc9183bb19bdb30ab8/docs/plan.md#L1-L15)

## Mac first, a server later

The first idea was to have the agent available even with the Mac closed, which a laptop cannot do: with the lid down it sleeps, and Telegram and the scheduled jobs stop with it. The final target is a small dedicated server for the agent, with the model staying on the Mac and reached over Tailscale. Until then everything runs on the Mac, packaged so the move needs no rework: the same compose file, the data in one directory, and the container already capped at the 2 GB such a server would have. In the measurements so far the container stayed under 430 MB, which leaves plenty of room.

[Source: the deployment decision](https://github.com/FilipeFantini/kleber/blob/1c4244704bc16f32753a5bcc9183bb19bdb30ab8/docs/adr/0001-deployment.md#L13-L31) · [Source: the container's memory](https://github.com/FilipeFantini/kleber/blob/1c4244704bc16f32753a5bcc9183bb19bdb30ab8/docs/results/2026-12-06-phase2-hermes.md#L15-L25)
