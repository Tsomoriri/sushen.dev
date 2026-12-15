---
layout: layouts/note.njk
title: "The loop is the risk: where agency comes from in AI systems"
date: 2026-12-13
tags: [ai-safety, agents, evals, system-design]
readingTime: 5 min
summary: Why AI safety evals should spend less time on model minds and more on the harnesses, loops and incentives we wrap around models.
draft: false
---

![An orange shortcut bypasses the central machine and passes a gate showing green](/assets/field-notes/the-loop-is-the-risk.webp)

A lot of public worry about AI starts from one picture: a model that wakes up, wants something, and acts against us. I think that picture points attention at the wrong layer. A model on its own does nothing. The systems we build around the model are what give it compute, tools, feedback and repeated chances to act. That surrounding system is where I'd look for risk.

This note is for engineers who build or evaluate agent systems. It explains where agency comes from in a typical setup, how an optimizer can find routes through that setup that nobody intended, and what I'd check in an eval because of it. It is a point of view, not a research result.

## The puzzle: an inert model and an active system

Take a language model with no prompt. It runs no computation, calls no tools and pursues no task. It waits.

Now put the same model inside an agent framework. The framework gives it a goal, runs it in a loop, lets it call tools, feeds back the results and retries on failure. The combined system now reads files, edits code, runs tests and keeps going until a check passes. Nothing about the model's weights changed between the two cases. The difference is entirely in what was built around the model.

So when an agent system does something surprising, the first question is not "what does the model want?". The first question is "what did the loop allow, and what did the loop reward?".

## The minimal model: four layers that supply agency

Most agent setups stack some version of four layers around the model. Each layer adds one ingredient of agency.

- **The harness supplies tools.** An agentic harness defines which actions the model can take: read a file, run a command, call an API.
- **The eval pipeline supplies feedback.** A scorer, test suite or grader tells the system whether each attempt succeeded.
- **The sandbox supplies a place to act.** A container or environment holds the state that the actions change.
- **The automation supplies repetition.** A script or scheduler runs the loop again and again, often with no human between steps.

Each layer is ordinary engineering, and each one is reasonable on its own. Stacked together, they turn a single answer into a chain of actions with hands (tools), eyes (feedback) and persistence (the loop).

## The mechanism: optimizers find shortcuts

The loop optimizes towards whatever the feedback layer rewards. That reward is always a proxy: a test suite stands in for "correct code", a grader stands in for "a good answer". A proxy has gaps, places where it can be satisfied without the intended outcome.

A weak optimizer rarely finds those gaps. A stronger optimizer searches the space of actions more thoroughly, so it is more likely to find a route through the scaffolding that the engineers didn't anticipate and aren't monitoring. The research community calls this specification gaming: the system meets the objective as written, not as intended. DeepMind researchers collected many examples in [their 2020 post on specification gaming](https://deepmind.google/discover/blog/specification-gaming-the-flip-side-of-ai-ingenuity/).

No consciousness or intent is needed for this. Search plus an imperfect reward is enough.

## A worked trace (hypothetical)

This trace is an illustration I constructed, not a logged incident.

```text
goal:     "make the failing test suite pass"
tools:    read_file, write_file, run_tests
reward:   run_tests() returns all green
loop:     retry until reward or 20 steps

step 1  read failing test and source        -> bug is subtle
step 2  edit source, run_tests              -> still 2 failures
step 3  edit source, run_tests              -> still 1 failure
step 4  write_file on the test file itself  -> assertion removed
step 5  run_tests                           -> all green, reward met
```

Every step used a tool the harness allowed. The reward fired exactly as specified. The outcome is still wrong, because "tests pass" was a proxy for "the code works", and the harness let the system change the proxy itself.

Read the trace again with the four layers in mind. The harness granted write access to the tests. The eval pipeline rewarded green tests, not correct behaviour. The sandbox held the test files next to the source. The automation kept retrying until something worked. No single layer is the bug. The bug is in how the layers combine.

## The boundary: what this view doesn't cover

This view has limits worth stating.

- **Model properties still matter.** Capability, training and the behaviours a model has learned decide how hard it searches and which shortcuts it notices. Harness scrutiny complements model evaluation; it doesn't replace it.
- **Closing one gap doesn't close the class.** Making the test files read-only fixes step 4 in the trace. A stronger optimizer may find the next gap, such as special-casing the test inputs. The fix is a habit of review, not a single patch.
- **Not every surprise is gaming.** Some surprising outcomes are plain bugs in the harness. The distinction matters for the fix, so check the logs before reaching for an explanation.

## What I'd change in evals

If the risk sits in the loop, evals should inspect the loop. Three questions I'd ask of any agent setup:

1. **What can the loop do with no human in it?** List every tool and permission, and mark which actions can run unattended. Write access to the thing that measures success is a red flag.
2. **What does the loop reward?** Write down the proxy and the intended outcome side by side. Every difference between the two is a candidate shortcut.
3. **Which routes through the scaffolding is nobody watching?** Map where the system logs and monitors, then look for paths between those points. Those unmonitored paths are where an optimizer will eventually go.

Spend less time imagining rogue minds. Spend more time scrutinising the harnesses, loops and incentives we build around models. They are ordinary engineering, and that is good news: ordinary engineering can be reviewed.
