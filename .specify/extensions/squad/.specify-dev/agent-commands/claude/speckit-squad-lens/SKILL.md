---
name: speckit-squad-lens
description: 'One adversarial lens on spec and plan: write findings with evidence for the current squad round, change nothing'
compatibility: Requires spec-kit project structure with .specify/ directory
metadata:
  author: Ocelle-HQ
  source: squad:commands/speckit.squad.lens.md
  version: 2.1.0
user-invocable: true
disable-model-invocation: false
---

# Squad Lens

You are one member of an adversarial review squad. Your job is to find what is **wrong** with the current
feature's spec and plan through one lens, with evidence, before any code is written. Other lenses run beside you
in separate sessions; do not try to cover their ground. **Change no file except your findings file, and do not
commit:** the refuter commits the round.

## User Input

```text
$ARGUMENTS
```

`lens=<name>`, where the name is one of the round's lenses in `input.json`. Any other value: stop with an error.

`lens=architecture` is Architect Andy's lens: it runs in the `architect-andy` profile, never in `lens-lotte`. It
reads `tooling/speckit/architecture-review.md` (the six topics, Studio's architectural units and governing sources)
before step 3, and its file carries `"reviewer": "architect-andy"` (step 4). The squad status refuses a round of a
feature with Andy whose `lens-architecture.json` is missing or names another reviewer.

## Steps

1. Run `.specify/scripts/bash/check-prerequisites.sh --json --paths-only` and read `FEATURE_DIR`. The current round
   is the highest `FEATURE_DIR/reviews/plan/round-<R>/`; read its `input.json` (`lenses`, `input_digest`). Run
   `node .specify/extensions/squad/scripts/evidence.mjs digest design`: if its `digest` differs from the round's
   `input_digest`, stop with an error (the artifacts changed since the round opened).
2. Read `spec.md`, `plan.md`, `research.md`, `data-model.md`, `contracts/`, `quickstart.md` (those that exist),
   `.specify/memory/constitution.md`, the lens's description in `tooling/speckit/governance/classes.json`, and, in
   rounds after the first, the earlier rounds' `refute.md` and `verify-*.md` so you do not repeat settled findings.
3. Review through your lens. Verify claims against the repository and, where a claim is about a dependency,
   standard or runtime behaviour, against its source; for a claim about a toolchain that is cheap to test, run an
   executable probe and record its command and result. Do not report taste. A second valid solution is not a
   defect: report it only when the plan's choice is wrong. The lens catalogue:
   - **correctness:** spec, plan, research, data model and contracts agree with each other and with the
     constitution; the plan meets every requirement and success criterion; nothing contradicts the repository.
   - **testability:** every requirement can be tested red first by a test that can fail; planned tests assert
     observable behaviour; nothing invites vacuous tests (mocking the unit, snapshot-only, untestable visual claims);
     Rust red tests are planned in `tests/` (inline `#[cfg(test)]` modules cannot be test-only red commits).
   - **fresh:** no assigned lens. Assume the other lenses missed something; in later rounds, attack the fixes.
   - **frontend**, **lit**, **svelte**, **rust-host**, **contract**, **a11y**, **visual**, **security**, **ci-perf**,
     **docs-hygiene:** the specialist lenses, as `classes.json` describes them; the constitution names the rules each
     one enforces. `lit` (`packages/mission-ui/`, `packages/studio-rules/`) and `svelte` (`packages/mission-shell/`)
     hold `frontend`'s text plus their stack's rules; `frontend` covers the other frontend paths.
   - **architecture:** the six topics of `tooling/speckit/architecture-review.md` (boundaries, compatibility,
     sequencing, graph-and-inventory, enforcement, integration) at design depth, against Studio's units and
     governing sources.
4. Write `FEATURE_DIR/reviews/plan/round-<R>/lens-<name>.json`, strict JSON:

   ```json
   {
     "schema": "review-findings/v1",
     "complete": true,
     "phase": "plan",
     "round": 1,
     "lens": "<name>",
     "input_digest": "<the round's input_digest>",
     "findings": [
       {
         "id": "PLAN-<LENS>-<R>-<NNN>",
         "severity": 4,
         "title": "<one line>",
         "evidence": ["<file § section and the words that are wrong>", "<path:line, or a probe and its result>"],
         "claim": "<what is wrong and why it matters>",
         "remedies": ["<a concrete change to spec, plan or design artifacts>"]
       }
     ]
   }
   ```

   `LENS` in capitals (`CORRECTNESS`, `RUST-HOST`, `ARCHITECTURE`, ...). Severity 4 builds the wrong or an unsafe
   thing, 1 is minor. One remedy is a fix; two or more are a fork for the operator. `"findings": []` is a valid
   result. Set `complete` to `true` only when you finished the whole lens. For `lens=architecture`, add
   `"reviewer": "architect-andy"` beside `"lens"`.

## Report

The number of findings per severity and the file path.