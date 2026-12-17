---
title: "Everything removable: one directory, one container, nothing on login"
summary: "How an assistant installed on the everyday computer leaves no trace outside one directory, why the agent's container doubles as a permission boundary, and how one command removes it all."
project: kleber
order: 3
published: 2026-12-08
updated: 2026-12-17
adrs: ["0001", "0004", "0005"]
---

Installing an AI stack on a personal computer usually leaves things behind: a Python here, a Homebrew formula there, a cache of models in a hidden folder nobody remembers. Kleber starts from the opposite rule. Everything it installs must be removable with a few commands, without leftovers spread around the system.

[Source: the isolation principle](https://github.com/FilipeFantini/kleber/blob/1c4244704bc16f32753a5bcc9183bb19bdb30ab8/README.md#L9-L13) · [Source: as the README states it now](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/README.md#L81-L83)

## One root directory

Everything lives under `~/.local-llm`, readable only by its owner: the Python runtime and oMLX, the model and its cache, the agent's memory, skills and scheduled jobs, the coding worker, and the local secrets. The repository holds templates and scripts only, with no secrets and no data, which is also why it can be public.

Python and oMLX are installed with uv into a virtual environment inside that directory, from oMLX's official wheel at a pinned version, and the install checks the file against a fixed sha256 before using it. Homebrew is not used at all, because the oMLX formula would pull Rust and another Python into the system. The model downloads and the uv cache are pointed at the same root, so not even the caches escape. The one exception is a small shim that oMLX creates by itself in its own folder, and the uninstall removes it. The coding worker follows the same rule: Pi is installed with npm into the root directory, at a pinned version and without running the package's install scripts, so nothing lands in the system's global packages.

[Source: what lives where](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/docs/operations.md#L85-L96) · [Source: the pinned install](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/Makefile#L54-L60) · [Source: the caches inside the root](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/Makefile#L1-L21) · [Source: no Homebrew, and the shim](https://github.com/FilipeFantini/kleber/blob/1c4244704bc16f32753a5bcc9183bb19bdb30ab8/README.md#L23) · [Source: the shim's removal](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/Makefile#L99-L104) · [Source: the coding worker's install](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/Makefile#L139-L152)

![Isolation: kleber on and kleber off start the launchd job, kept outside LaunchAgents, which runs the oMLX server natively on Metal, and the Hermes container, with no published ports and a 2 GB memory cap; oMLX uses the Python runtime installed by uv from a wheel checked by sha256, and the model weights with their SSD cache; the container reads and writes the agent's data and reads the inbox folder only; make nuke removes the one directory that holds all of it](/diagrams/kleber-isolation.svg)

## The container as a boundary

Running the agent in Docker on the Mac is not only about keeping its dependencies off the system. The agent has a terminal and file tools, and inside the container they only see what is mounted into it: the agent's own data, and one inbox folder, read-only. To have it read a document, the document is copied there. In other words, the limit on what the agent can touch is a real permission boundary, not just an instruction in its prompt asking it to behave.

The container also publishes no ports, and its memory is capped at 2 GB, the size of the server it may move to later. So the cap is a measurement too: if the agent fits here, it fits there.

[Source: why Docker](https://github.com/FilipeFantini/kleber/blob/1c4244704bc16f32753a5bcc9183bb19bdb30ab8/README.md#L25-L31) · [Source: the mounts and the cap](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/deploy/mac/compose.yaml#L11-L24) · [Source: the inbox](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/docs/operations.md#L62)

## Nothing starts on login

oMLX runs as a launchd job, macOS's own service manager, but its definition is kept inside the root directory and not in `LaunchAgents`, the folder macOS reads at login. So nothing starts by itself: `kleber on` loads the job, opens Docker Desktop if needed and starts the container, and `kleber off` stops both. The model also leaves memory by itself after 15 minutes without use.

The `kleber` command itself is installed inside the root directory too, and it runs only a fixed list of everyday targets: on, off, status, logs, chat, ask, stats and backup. The destructive ones, removing everything or uninstalling a piece, stay behind `make` inside the repository, so they cannot be typed by accident from any folder.

[Source: the launchd job outside LaunchAgents](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/docs/operations.md#L94) · [Source: on and off](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/Makefile#L27-L50) · [Source: the kleber command](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/scripts/kleber#L1-L11) · [Source: its install](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/docs/operations.md#L15-L22) · [Source: the idle unload](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/docs/operations.md#L39)

## One command to remove it all

`make nuke` first asks for the word DELETE to be typed, and only then stops the service, removes the container and its image, and deletes the root directory. Removing a piece at a time works too: oMLX alone, the agent alone, the coding worker, or the model folder.

[Source: the removal targets](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/Makefile#L164-L168) · [Source: one piece at a time](https://github.com/FilipeFantini/kleber/blob/db1d598f909948b1425ee9153656c8c2b6ba549d/README.md#L85-L89)
