---
layout: layouts/note.njk
title: "Borrowed agency: why agent loops are automation chains"
date: 2026-12-14
tags: [llm-agents, automation, system-design, ai-safety]
readingTime: 5 min
summary: A model without a prompt is dormant. The autonomy we see in AI agents comes from the boundary we write and the loop we build, and so does the responsibility.
draft: false
---

![A microchip inside a bounded circuit with branching paths and a stop gate](/assets/field-notes/borrowed-agency-agent-loops.webp)

When an AI agent works through a task step by step, it is easy to describe it as if it decided to do so. It searched, it changed its plan, it stopped when it was satisfied. I think that language hides where the decisions were actually made. The model supplies capability. The prompt and the loop around the model supply the direction, and people write both.

This note is for engineers who build or reason about agent systems. It explains why a model on its own is dormant, how a recursive agent loop works as an automation chain, and what that means for the questions we ask about agents. It is a point of view, not a research result.

## The puzzle: capability with no agency

Run a language model with no system prompt and no user input. Nothing happens. The weights hold a great deal of capability, but the model computes nothing, calls nothing and pursues nothing until a request arrives.

In that sense, model intelligence is reactive. The model turns information into an output only when someone channels it with an intent: a question, an instruction, a goal.

Yet agent systems clearly run for many steps without a person typing each one. If the model contributes no agency of its own, the agency in those runs has to come from somewhere else.

## The minimal model: a boundary and a chain

A recursive agent loop has two parts that matter here.

- **The prompt sets the boundary condition.** It states the goal, names the tools the model may use and defines when to stop. Everything the loop does later happens inside this boundary.
- **The architecture executes the chain.** A controller sends the current state to the model, takes the model's proposed action, runs it with a tool, appends the result to the state and calls the model again.

Each output becomes the next input. The chain continues until a stopping rule fires: the goal is met, a step limit is reached or an error ends the run.

Described this way, an agent loop is an automation chain, the same kind of thing as a build pipeline or a scheduled job. The difference is that one step in the chain is a model that chooses the next action from a set of allowed actions, instead of a fixed script that always takes the same one.

## A worked trace (hypothetical)

This trace is an illustration I constructed, not a logged run.

```text
prompt:   "Find three sources that answer the question. Stop when you
           have three, or after ten searches."
tools:    search, read_page, save_note
stop:     notes == 3  OR  searches == 10

step 1  search("question terms")         -> 8 results
step 2  read_page(result 1)              -> off-topic, dropped
step 3  read_page(result 2)              -> relevant, save_note (1/3)
step 4  search("narrower terms")         -> 6 results
step 5  read_page(result 1)              -> relevant, save_note (2/3)
step 6  read_page(result 3)              -> relevant, save_note (3/3)
stop    notes == 3                       -> run ends
```

From the outside, steps 2 and 4 look like judgement: the agent rejected a page and refined its search. Inside the chain, they are choices from a menu the prompt and the tool list defined. The goal (three sources), the allowed actions (search, read, save) and both exit conditions (three notes or ten searches) all existed before step 1 ran. The model selected among options. People drew the boundary that made those the only options.

## The boundary case: systems that update themselves

The strongest objection is a self-updating system: an agent that edits its own prompt, writes new tools or adjusts its own stopping rule. That looks like a system setting its own boundary.

Look at how such a system is built. Some component has to allow the self-update: a tool that writes to the prompt file, a step that registers new tools, a rule that decides when a change is accepted. Each of those is a script we designed to do exactly that, under criteria we specified. The self-update is one more link in the chain, and the boundary has moved up one level instead of disappearing.

This view has limits worth stating.

- **Designed is not the same as foreseen.** A boundary we wrote can still contain paths we never imagined. A model that searches hard inside a loose boundary can find surprising routes to the goal. Borrowed agency does not mean predictable behaviour.
- **A prompt is a soft boundary.** A stopping rule written in natural language is an instruction the model may misread or ignore. A stopping rule enforced by the controller, such as a hard step limit or a tool that does not exist, is a firm one. Where it matters, put the boundary in the architecture, not only in the prose.
- **Model properties still matter.** Training and capability decide how the model chooses inside the boundary. Looking at the loop complements looking at the model; it does not replace it.

## What this changes

If the agency in an agent is borrowed, the useful questions move from the model's inner life to the design of the chain. Three I would ask of any agent setup:

1. **What boundary did the prompt set?** Write down the goal, the tools and the stopping rule, and mark which of them the architecture enforces and which rest only on the model following instructions.
2. **What can the architecture do inside that boundary?** List every action the controller will execute without a person in the loop.
3. **Under which criteria did we let the system change itself?** If anything in the loop can edit the prompt, the tools or the stopping rule, name the component that allows it and the rule that approves the change.

The agency in an agent is borrowed from the people who designed the loop. So is the responsibility. That is a useful place for responsibility to sit, because a loop is something engineers can read, test and change.
