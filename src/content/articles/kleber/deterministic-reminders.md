---
title: "Reminders without the model: a hook that rewrites the scheduled job"
summary: "Why reminders written by a local model failed when they ran, and how a small hook turns each one into a script that prints the text, so delivery no longer depends on the model."
project: kleber
order: 5
published: 2026-12-08
adrs: []
---

"Remind me in 20 minutes to call the bank" sounds like the easiest thing an assistant can do. With Gemma, it was not.

## Why reminders failed

A reminder in Hermes is a scheduled job: the model calls the `cronjob_manage` tool with a schedule and a prompt, and when the time comes Hermes starts a fresh session and runs that prompt. The catch is in the word fresh. The model writes the prompt now, but another session reads it later, without the conversation around it. Gemma would write something like "remind the user to call the bank", and the session that ran it twenty minutes later read that literally, as a request to schedule a reminder, and failed.

The agent's system prompt tells the model how to word a reminder and how to behave when running one. Even so, delivery still depended on the model getting it right twice, and the hook was written because Gemma did not do that reliably.

[Source: the problem, in the hook](https://github.com/FilipeFantini/kleber/blob/9bfc28e175578dee60d9d87a0e4a88148f90216a/config/hermes/hooks/reminder_hook.py#L1-L11) · [Source: the instructions in the system prompt](https://github.com/FilipeFantini/kleber/blob/9bfc28e175578dee60d9d87a0e4a88148f90216a/config/hermes/SOUL.md#L3-L5)

## The hook

Hermes can run a hook before a tool call: a script that receives the call and may change it. Kleber's hook watches `cronjob_manage` calls that create a job. When the prompt looks like a reminder, it extracts the text, writes a tiny script that prints "⏰" followed by that text, and changes the call to run the script with `no_agent`, which means no model at all when the job fires. Anything else passes through untouched.

So the model still decides that a reminder should exist and when, which it does well. What it no longer does is write a prompt for its own future self, which is the part it did badly.

[Source: the hook's main step](https://github.com/FilipeFantini/kleber/blob/9bfc28e175578dee60d9d87a0e4a88148f90216a/config/hermes/hooks/reminder_hook.py#L91-L108) · [Source: the hook in the configuration](https://github.com/FilipeFantini/kleber/blob/9bfc28e175578dee60d9d87a0e4a88148f90216a/config/hermes/config.yaml.tmpl#L44-L54)

![Reminder sequence: the phone asks Hermes, running Gemma, for a reminder in 20 minutes; Hermes calls cronjob_manage with a prompt the model wrote; the pre_tool_call hook sees a reminder, writes a script that prints the text and returns a modified call that runs that script with no agent; Hermes confirms only after the tool call succeeded; 20 minutes later Hermes cron runs the script, with no model involved, and the phone receives the reminder text](/diagrams/kleber-reminders.svg)

## Telling a reminder from a task

The hard part is deciding what counts as a reminder. A prompt with a reminder word in Portuguese or English counts, and so does a short one-off prompt without one, such as "drink water now". Otherwise, a prompt with a task verb (search, check, summarize, send) does not count, even when it mentions a reminder somewhere, because "check the weather and let me know" needs the agent when it runs. The exception is a prompt that already starts with a reminder phrase or carries the "⏰": that one is a reminder whatever verbs follow. Scripts for one-off reminders are pruned after 30 days; those of recurring jobs live as long as their job.

[Source: the patterns](https://github.com/FilipeFantini/kleber/blob/9bfc28e175578dee60d9d87a0e4a88148f90216a/config/hermes/hooks/reminder_hook.py#L21-L29) · [Source: the classification](https://github.com/FilipeFantini/kleber/blob/9bfc28e175578dee60d9d87a0e4a88148f90216a/config/hermes/hooks/reminder_hook.py#L64-L79) · [Source: the pruning](https://github.com/FilipeFantini/kleber/blob/9bfc28e175578dee60d9d87a0e4a88148f90216a/config/hermes/hooks/reminder_hook.py#L82-L88)

## What it does not guarantee

Reminders are a convenience, not something to rely on for anything critical. Creating one still depends on the model calling the tool in the first place, and nothing fires while the assistant is off.

[Source: the operations guide](https://github.com/FilipeFantini/kleber/blob/9bfc28e175578dee60d9d87a0e4a88148f90216a/docs/operations.md#L51)
