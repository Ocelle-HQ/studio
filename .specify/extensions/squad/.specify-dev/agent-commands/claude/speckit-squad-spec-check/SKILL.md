---
name: speckit-squad-spec-check
description: 'Check spec.md on its own: ambiguity, testability, acceptance scenarios, constitution conflicts; write a report bound to the spec''s digest, change nothing'
compatibility: Requires spec-kit project structure with .specify/ directory
metadata:
  author: Ocelle-HQ
  source: squad:commands/speckit.squad.spec-check.md
  version: 2.0.0
user-invocable: true
disable-model-invocation: false
---

# Spec Check

Analyse the current feature's `spec.md` on its own, right after `/speckit-specify` and before planning. This is
the spec-stage counterpart of `/speckit-analyze`, which needs `tasks.md` and runs later. **Change no file except
the report.**

## User Input

```text
$ARGUMENTS
```

No input is needed.

## Steps

1. Run `.specify/scripts/bash/check-prerequisites.sh --json --paths-only` and read `FEATURE_DIR`. Read `spec.md`,
   `checklists/requirements.md` if present, `.specify/memory/constitution.md`, and the earlier checks and fix
   notes in `FEATURE_DIR/reviews/spec/`.
2. Run `node .specify/extensions/squad/scripts/evidence.mjs digest spec` and keep its `digest`: the report is bound
   to exactly the spec you read. If you notice the spec change while you work, start again.
3. Check, citing the section or line for every finding:
   - **Ambiguity:** vague words (fast, simple, robust, as needed), undefined terms, `[NEEDS CLARIFICATION]` left in.
   - **Testability:** every functional requirement and success criterion can be shown true or false by a test
     that could fail (constitution, Test-First). Name the ones that cannot.
   - **Stories:** every user story has a priority, an independent test and acceptance scenarios in
     Given/When/Then form; each scenario is observable (rendered DOM and accessibility tree, emitted events and
     their payloads, host responses, Rust return values).
   - **Coverage:** requirements without a story, stories without requirements; edge cases missing for the view
     states (loading, error, empty, ready), long text, narrow width, keyboard-only use, both themes, and for hosts
     the failure paths (service missing, malformed contract data, refused Host or Origin).
   - **Constitution:** requirements that conflict with a principle: I/O in a screen, data not in through properties
     or intents not out through `studio-*` events, a host or app boundary crossed, a contract change without both
     runtimes, a non-`studio-` name, a hand-rolled primitive the Ocelle components provide, a private reference.
   - **Scope:** implementation detail in the spec (it belongs in the plan), or a need named with no consumer.
   - **Earlier checks:** each blocking finding of the previous check is resolved as its fix note says.
4. Severity per finding: `blocking` (planning on this spec would build the wrong thing or an untestable thing),
   `operator` (only the operator can answer: a product decision, a priority, a missing fact), or `note`.
   An empty table is a valid result. Do not invent findings to look thorough.
5. Write `FEATURE_DIR/reviews/spec/check-<k>.md`, `<k>` one more than the highest existing check:

   ```markdown
   ---
   check: <k>
   verdict: clean | issues
   input_digest: <the digest from step 2>
   ---

   # Spec check <k>

   | ID | Severity | Where | Finding | Fix |
   |----|----------|-------|---------|-----|
   | SPEC-<k>-01 | blocking | spec.md FR-003 | ... | ... |
   ```

   `verdict` is `clean` only when no row is `blocking` or `operator`, and `issues` only when at least one is.
6. Run `.specify/extensions/squad/scripts/spec-status.sh`. It must print `"ok":true`; if it lists problems with your
   report, correct the report (never the spec) and run it again.
7. Commit only the report: `docs(spec): check <k> — <verdict>`, signed off. Do not push.

## Report

The verdict, the counts per severity, and the operator questions word for word.