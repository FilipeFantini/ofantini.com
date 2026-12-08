---
title: "Everything removable: one directory, one container, nothing on login"
summary: "How an assistant installed on the everyday computer leaves no trace outside one directory, why the agent's container doubles as a permission boundary, and how one command removes it all."
project: kleber
order: 3
published: 2026-12-08
adrs: ["0001", "0004"]
---

Installing an AI stack on a personal computer usually leaves things behind: a Python here, a Homebrew formula there, a cache of models in a hidden folder nobody remembers. Kleber starts from the opposite rule. Everything it installs must be removable with a few commands, without leftovers spread around the system.

[Source: the isolation principle](https://github.com/FilipeFantini/kleber/blob/9bfc28e175578dee60d9d87a0e4a88148f90216a/README.md#L9-L13)

## One root directory

Everything lives under `~/.local-llm`, readable only by its owner: the Python runtime and oMLX, the model and its cache, the agent's memory, skills and scheduled jobs, and the local secrets. The repository holds templates and scripts only, with no secrets and no data, which is also why it can be public.

Python and oMLX are installed with uv into a virtual environment inside that directory, from oMLX's official wheel at a pinned version, and the install checks the file against a fixed sha256 before using it. Homebrew is not used at all, because the oMLX formula would pull Rust and another Python into the system. The model downloads and the uv cache are pointed at the same root, so not even the caches escape. The one exception is a small shim that oMLX creates by itself in its own folder, and the uninstall removes it.

[Source: what lives where](https://github.com/FilipeFantini/kleber/blob/9bfc28e175578dee60d9d87a0e4a88148f90216a/README.md#L15-L23) · [Source: the pinned install](https://github.com/FilipeFantini/kleber/blob/9bfc28e175578dee60d9d87a0e4a88148f90216a/Makefile#L42-L48) · [Source: the caches inside the root](https://github.com/FilipeFantini/kleber/blob/9bfc28e175578dee60d9d87a0e4a88148f90216a/Makefile#L1-L20) · [Source: the shim](https://github.com/FilipeFantini/kleber/blob/9bfc28e175578dee60d9d87a0e4a88148f90216a/README.md#L23)

![Isolation: make on and make off start the launchd job, kept outside LaunchAgents, which runs the oMLX server natively on Metal, and the Hermes container, with no published ports and a 2 GB memory cap; oMLX uses the Python runtime installed by uv from a wheel checked by sha256, and the model weights with their SSD cache; the container reads and writes the agent's data and reads the inbox folder only; make nuke removes the one directory that holds all of it](/diagrams/kleber-isolation.svg)

## The container as a boundary

Running the agent in Docker on the Mac is not only about keeping its dependencies off the system. The agent has a terminal and file tools, and inside the container they only see what is mounted into it: the agent's own data, and one inbox folder, read-only. To have it read a document, the document is copied there. In other words, the limit on what the agent can touch is a real permission boundary, not just an instruction in its prompt asking it to behave.

The container also publishes no ports, and its memory is capped at 2 GB, the size of the server it may move to later. So the cap is a measurement too: if the agent fits here, it fits there.

[Source: why Docker](https://github.com/FilipeFantini/kleber/blob/9bfc28e175578dee60d9d87a0e4a88148f90216a/README.md#L25-L31) · [Source: the mounts and the cap](https://github.com/FilipeFantini/kleber/blob/9bfc28e175578dee60d9d87a0e4a88148f90216a/deploy/mac/compose.yaml#L11-L24) · [Source: the inbox](https://github.com/FilipeFantini/kleber/blob/9bfc28e175578dee60d9d87a0e4a88148f90216a/docs/operations.md#L53)

## Nothing starts on login

oMLX runs as a launchd job, macOS's own service manager, but its definition is kept inside the root directory and not in `LaunchAgents`, the folder macOS reads at login. So nothing starts by itself: `make on` loads the job and starts the container, and `make off` stops both. The model also leaves memory by itself after 15 minutes without use.

[Source: the launchd job outside LaunchAgents](https://github.com/FilipeFantini/kleber/blob/9bfc28e175578dee60d9d87a0e4a88148f90216a/docs/operations.md#L61-L72) · [Source: on and off](https://github.com/FilipeFantini/kleber/blob/9bfc28e175578dee60d9d87a0e4a88148f90216a/Makefile#L26-L38) · [Source: the idle unload](https://github.com/FilipeFantini/kleber/blob/9bfc28e175578dee60d9d87a0e4a88148f90216a/docs/operations.md#L30)

## One command to remove it all

`make nuke` stops the service, removes the container and its image, and deletes the root directory, after asking for the word DELETE to be typed. Removing a piece at a time works too: oMLX alone, the agent alone, or the model folder.

[Source: the removal targets](https://github.com/FilipeFantini/kleber/blob/9bfc28e175578dee60d9d87a0e4a88148f90216a/Makefile#L136-L138)
