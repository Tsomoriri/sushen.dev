---
layout: layouts/note.njk
title: "Label, neighbours, tolerance: one mapping for a family of messy spreadsheets"
date: 2026-12-02
tags: [data-engineering, excel, system-design]
readingTime: 6 min
summary: How to pull values out of human-designed Excel templates without a parser per template, and why the low-level rule matters more than the orchestration around it.
draft: false
---

Most organisations hold years of data in spreadsheets that people designed by hand. Each team made its own template. Headers move, rows get inserted, labels are spelled three ways, and someone always merges a few cells to make the sheet look tidy. When that data has to move into a structured system, the obvious approach fails: a fixed map of cell addresses breaks the moment a template drifts.

This note explains a rule that holds up across a family of similar templates, the engineering that makes it safe to run on many files, and where I'd take it next. It is written for engineers who have parsed spreadsheets before and found that fixed addresses don't survive contact with real files.

## The puzzle: same meaning, different positions

Take one value, say a reference date. In one template it sits in C4, under a header "Ref. Date". In another it sits in E7, to the right of "Reference date:". In a third, the label is a merged block across two columns and the value sits below the block.

A human reads all three instantly. The human isn't remembering addresses. The human finds the label and looks next to it.

## The minimal model: three ideas

The rule copies that human behaviour in three steps.

**1. Find the label, not the cell.** For each field, write one tolerant regular expression for its label. It should accept the spellings people actually use: case, punctuation, abbreviations, a trailing colon. Scan the sheet for cells whose text matches. The label's position becomes the anchor, wherever it landed in this file.

**2. Look at the cells that touch the label.** A value almost always sits beside or below its label. Collect the neighbouring cells of the anchor as candidates. If the label is a merged block, the neighbourhood is the cells that touch the whole block, not only its top-left cell. This single detail removes a large class of misses, because merged headers are where human-designed templates are most creative.

**3. Accept a value only within tolerance.** Each candidate is checked against what the field should look like: a type, a format, a plausible range. A candidate that fits gets a confidence score. A candidate that doesn't fit is rejected and recorded, not guessed.

The result is one rough mapping per field (a label pattern, a neighbourhood shape and a tolerance) that serves every template in the family.

## A worked trace

Pseudocode, untested, to show the shape of the rule:

```text
for field in mapping:
    anchors = cells where field.label_regex matches cell.text
    for anchor in anchors:
        block = merged_range(anchor) or anchor        # step 2: merged cells stretch the search
        for cell in cells_touching(block, order=[right, below, left, above]):
            score = field.check(cell.value)          # step 3: type, format, range
            if score >= field.tolerance:
                emit(field, cell.value, score, where=cell.address)
                break
            else:
                log_reject(field, cell, score)
    if nothing emitted:
        log_missing(field, sheet)
```

Run it on the three templates above. In the first, the regex finds "Ref. Date" in C3; the cell below passes the date check. In the second, it finds "Reference date:"; the cell to the right passes. In the third, it finds the merged block; the search covers every cell along the bottom edge of the block and picks the one that passes. Three positions, one mapping.

## The boundary cases

The rule is not magic, and its failures are worth naming.

- **Two labels match.** A sheet can repeat a label in a notes column. Rank anchors, or require that the anchor sits in the part of the sheet where headers usually live.
- **The value is two cells away.** A blank spacer column defeats a strict neighbourhood. Widening the neighbourhood raises recall and lowers precision, so widen per field, not globally.
- **The value is plausible but wrong.** A date next to a date label can still be the wrong date. Tolerance checks catch format errors, not meaning errors. That gap is why the confidence score and the reject log exist: a human reviews the low-confidence tail instead of trusting a silent guess.

## The engineering around the rule

A good rule is not enough when it runs on many files. Four pieces of plumbing made it safe:

- **Parallel workers.** Each file is independent, so separate workers process files in parallel.
- **Bounded memory.** Output is sharded across files and RAM use is capped, so one huge workbook can't take the run down.
- **A decision log.** Every emit, reject and miss is logged with its sheet and cell address. When a number looks wrong, the log shows where it came from.
- **A terminal UI.** Current stats, ETA, rows read, confidence and skipped files, live. Watching the confidence distribution during a run shows template drift long before the final report does.

## Where it goes next

The mapping today is static: a person writes the label patterns and tolerances. The next step I'd take is to let a local LLM orchestrate the steps (propose a mapping for a new template, run extraction, read the reject log, adjust) and to use a small vision model to check each sheet image against what was extracted. Processing and validation would then run in step, as an agentic flow rather than a fixed pipeline. This part is a design, not something I have built.

## Think low level

The lesson I keep coming back to is broader than spreadsheets. AI orchestrators can now manage high-level code and abstractions well. What they can't do is invent the right core concept for you. That concept is low level: here, "label, neighbours, tolerance".

If you define the low-level concept fully and thoroughly, an orchestrator can build out the design around it, with the tests, validation and learning loops it needs. If you leave the concept vague, the orchestration only automates the vagueness.

So when I approach a problem now, I start at the bottom. What is the smallest rule that would make a human's judgement repeatable? Everything else is scaffolding around it.
