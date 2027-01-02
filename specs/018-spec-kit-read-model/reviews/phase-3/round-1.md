---
phase: 3
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: d573c95b9fac67888771c78d1c8c070a41a79608
head: ba9a15b175c8d039814b1b06620fe1c1c6722225
tdd_check: pass
lenses: [contract, frontend, rust-host, ci-perf, docs-hygiene]
---

# Phase 3 review, round 1

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R1-01 | blocking | other | ci-perf | specs/018-spec-kit-read-model/tasks.md:430-442; specs/018-spec-kit-read-model/plan.md:68-79, 338-339; specs/018-spec-kit-read-model/reviews/phase-3/measurements.md:12, 36-40 | T038 is still unticked. Its CI part has not been done: no CI run of phase 3's commits exists or was relayed (the orchestrator relayed only run 53099945556 at cea6302, the phase-2 head), so the contract gate step and the contract proof leg are not observed for this candidate. The implementer's own estimate is that phase 3 adds 15 to 25 s to the proof leg. At phase 2's head only 9 s of the +70 s budget were left (511 s against 450 s), so the leg would come to about 526 to 536 s against 520 s. plan.md says growth over a budget stops the phase for the operator. My local run of the leg passed (265 s wall, see Checks run), but plan.md measures the budget on CI, and a local figure is not a substitute (measurements.md says the same). I cannot obtain this evidence here, and no written operator acceptance of the gap exists. | Push the phase and read the branch's CI run at the phase-3 head. Record the contract gate step and proof-leg times, with their growth over the phase-1 base, in the phase's measurements, and tick T038. If either growth exceeds its budget (+20 s step, +70 s leg), the operator decides in writing (for example a larger budget or a cheaper plant 4) before the phase is accepted. |
| R1-02 | blocking | contract-fidelity | contract | scripts/spec-kit-contract/no-copy.test.mjs:29-43, 154-165; scripts/spec-kit-contract/no-copy.mjs:139, 162; specs/018-spec-kit-read-model/contracts/no-copy.md:69; specs/018-spec-kit-read-model/research.md:473-474 | The contract says the stock quality-checklist text, "present in both a raw tree and `specs/*/checklists/requirements.md`", is never a finding (no-copy.md § Tests; R12 rationale: the checklist text that every `/speckit.specify` writes is never a finding). That is not true of the check as built. The stock prompt tells the agent to update the checklist with its pass or fail status (contracts/spec-kit/fixtures/raw/spec-only/.agent-commands/speckit.specify.md:234), so generated checklists carry ticked `- [x]` items, and every Studio `specs/*/checklists/requirements.md` carries 16 or 17 of them. The stock set holds only the unticked `- [ ]` form, so the ticked run is in no stock file. The test at no-copy.test.mjs:154 uses the unticked form, which no generated checklist holds, so it passes without proving the contract's claim. I probed this in a disposable worktree outside the repository (not committed). I took the agent's per-item notes out of `raw/spec-only/specs/001-watering-rota/checklists/requirements.md`, leaving the ticked stock checklist, committed the change and ran `no-copy.mjs`. It exited 1 with three body-copy findings (521, 512 and 252 chars) against `specs/005-rust-crate-rename`, `specs/003-security-age-exceptions` and `specs/001-stack-specialist-implementers` checklists. The committed corpus passes only because the agent added a one-line note to every item, which 250a90f's message says was done so that no 200-character run repeats a Studio checklist. PROVENANCE.md records these notes as the agent's output, not as a required step or a hand edit. An SC-005 replay that follows the record can therefore produce a corpus that fails the gate. Either the check enforces a stricter rule than the one documented, or the record is incomplete. This is a design conflict, so I escalate it and do not pick the fix. | Operator or plan decision, then a change that matches it. Either (a) make the documented rule hold: generated ticked checklist text becomes stock, for example by normalizing the checkbox mark or by adding the ticked stock form to the stock set, with a red test that uses the ticked form in a raw tree and in a Studio `specs/*/checklists/requirements.md`; or (b) amend contracts/no-copy.md § Tests and R12 to say that ticked checklists are findings, and record the per-item notes in PROVENANCE.md and R11 as a required generation step (or a hand edit), so that SC-005 replays it. |
| R1-03 | note | red-first | ci-perf | specs/018-spec-kit-read-model/reviews/phase-3/tdd-check.json | `tdd-check.json` records head 749ae47, and HEAD is ba9a15b. `git diff --name-only 749ae47 ba9a15b` lists only the evidence files under `reviews/phase-3/`, so the code judged is identical. This is the same pattern phase 2 had. I did not rerun `tdd-check.sh 3`, and I read its recorded result and logs (Test quality). | None. |
| R1-04 | note | contract-fidelity | contract | scripts/spec-kit-contract/no-copy.mjs:29, 114-134 | A name copy is found only in a path segment that starts with the `NNN-` or timestamp prefix, which is contracts/no-copy.md's rule. A Studio feature id used only inside model fixtures is not caught: in the file-name form `feature.<id>.yaml` or in a `featureId` value, because neither is such a segment and either is shorter than 200 characters. Today every model feature id has a raw directory of the same name, which is checked. I found this by reading the code and did not probe it. | None for this phase. Worth a sentence in contracts/no-copy.md, or a check of model ids against the Studio slugs. |
| R1-05 | note | contract-fidelity | contract | scripts/spec-kit-contract/no-copy.mjs:25, 139, 162 | The stock set is defined by path (every file under a raw tree's `.specify/` and `.agent-commands/`). So Studio text placed in such a file is never a finding, and its windows are also dropped for every other corpus file. This matches contracts/no-copy.md § Sides. It relies on those directories holding only installed stock files, which the entry allow-list of no-parse checks only one level deep. | None for this phase. |
| R1-06 | note | docs-hygiene | docs-hygiene | contracts/spec-kit/fixtures/raw/with-workflow-run/.specify/workflows/runs/714c501f/state.json:39 | The redaction step rewrote the absolute scratch path to `<tmp>/...`, as R11 requires, and `pnpm hygiene` reports 0. The rest of the path still names the generating session's scratch directory layout and the implementer's working directory name. That is harmless, but it is Studio-side detail in a fixture that should look like a customer's repository. | None required. The operator may prefer a neutral placeholder path. |
| R1-07 | note | other | docs-hygiene | NOTICE:39-68 | The Spec Kit section names the upstream, version 1.4.8, the commit in `tooling/speckit/COMMIT` and the paths, as R11 asks. I could not check the licence text against `LICENSE` at the pinned commit: this session has no access to `github/spec-kit`. It is the standard MIT text with "Copyright GitHub, Inc.". | None. Whoever has access can diff it once. |
| R1-08 | note | other | docs-hygiene | commit d36a2bf (specs/018-spec-kit-read-model/research.md R11, plan.md:84-87, 107, 142, 200, spec.md:28-30, 337-338, data-model.md:48, tasks.md:393-407) | I checked the relayed option-A decisions, and each is in the documents as the commit lists it. U9: the R11 per-situation table, E1 to E5 and the workflow-run origin. C12: E5 and T032's truncated fixture. Principle II: it cites the amended principle in the wording of constitution II (lines 22-34). I14: R1–R18 and the README hygiene-row comment. A1: the new SC-006 wording. Version-file naming: data-model.md and R6. The implementation follows each one: the commands in PROVENANCE.md equal the R11 table, E1 to E5 are in the raw trees as described, and the truncated fixture is the first 262144 bytes of the 300854-byte file. The decisions are recorded as relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck, not with the operator's own id. The repository cannot show the operator's consent itself (constitution VIII). The mission's earlier records use the same pattern. | None. The operator confirms at merge. |

## Contract fidelity

- **Corpus (T031, FR-015, FR-016, FR-018).** There are six raw trees, one per US3 scenario-5 situation, with 215 tracked files
  and 1849757 bytes, which matches PROVENANCE.md § Sizes. The corpus files name no Studio, Ocelle or Kiblet. No absolute path
  remains (hygiene 0). E1 (T001 to T003 checked), E2 (no `research.md` in `002-backup-report`), E3 (`- [~]` at
  line 44), E4 (a 56-byte `handover.txt`) and E5 (300854 bytes) are present exactly as recorded.
- **Model mirrors raw (T032, FR-015a).** I compared the model with the raw trees using a script outside the repository.
  Every situation `getDocumentContent` (31 documents) has the raw file's exact byte size and exact text, and the
  truncated one holds exactly the first 262144 bytes. Every `listDocuments` entry names an existing raw file with its
  size, and lists every tracked file of its feature directory (2, 7, 6, 8 and 8 files). The task counts equal the raw
  checkbox counts (13/3, 12/0; in `unknown-content`, the `[~]` line is a `task-line` unknown at line 44, and
  `handover.txt` is a `file` unknown of kind `unknown`). The workflow run matches `state.json` (id, workflow,
  `failed`, step `specify`, the times). The change script's base, F (`002-backup-report`, tasked, 0 checked) and G
  (`003-pantry-stock`) follow client-port.md § Scripted sequence step by step. No committed script reads a raw tree.
- **No raw-tree reader (FR-019, R13, including the dynamic-path caveat).** `no-parse.mjs` lists paths and never opens a
  file under the raw tree (the injected `readFile` test proves it). Its reference allow-list equals R13's, and its
  entry allow-lists equal R11's. I also searched the whole repository for code that builds the path at run time
  (`'raw'` joins, `SPEC_KIT_LAYOUT.fixtures` uses, readers of `contracts/spec-kit/fixtures`). `loadModel` reads only
  `fixtures/model/`, and `check.mjs` reads only PROVENANCE.md (as Markdown, C9). `check.test.mjs` copies the model,
  PROVENANCE.md and the read model, never a raw tree. The wire test reads only the generated JSON. ESLint ignores the
  raw trees (R14). Only no-copy and the hygiene gate read raw files, as plain text.
- **no-copy (T034, FR-017).** The normalization, the 200-character window, the tracked-files-only rule, the stock-set
  exclusion by the informative method, fail-closed exit 2 on an empty side or stock set (also on a git or read error),
  and the output formats all follow contracts/no-copy.md. The rolling hash's candidates are confirmed character by
  character before a finding. The timestamp-first prefix order is justified in the code and the commit. R1-02 is the
  exception: the documented semantics differ from the actual ones.
- **Checks and scripts (T035).** `check.mjs` validates each model read against its operation's response schema. It
  checks the getFeature and getDocumentContent parameters, the PROVENANCE.md mapping in both directions, the six
  situations, the script envelope, the ChangeEvent schema and seq (opens with `reset opened` at 1, then +1), and counts
  the model reads and events. `coherence.mjs` applies rules 1 to 6 per situation (plus duplicate reads), step coverage
  per data-model.md "Reads a change covers" (a reset with a replacement fails), and rules 1 to 4, rule 6 and the
  derivation invariants on every post-step view. I compared each coverage row with the table: they match.
  `generate.mjs` writes `spec-kit.fixtures.json` and `spec-kit.changes.json` with their counts, and the check byte-compares them.
  `contract:check` chains the three spec-kit commands with `&&` (the wiring test asserts it).
- **Rust side (T029, SC-007, constitution III).** The fixtures class reads each situation read and each replacement
  as the response schema its route names, round-trips it and compares with `Value ==`, with the `count` floor. Node
  (ajv) and Rust check the same generated JSON. No struct changed, and phase 3 made no change to the generated TS types.
- **Plant 4 (T037).** It is anchored on PROVENANCE.md's scaffold anchor line (one occurrence), and its paragraph is
  over 250 characters of research.md R11 that is not in any stock file. Its pattern is `text copied from`. It targets
  no raw-tree path. The local leg proves it.
- **Docs (T033, T036).** README.md's `contracts/fixtures/` table gains both files, and contracts/spec-kit/README.md
  gains the layout and the rules. PROVENANCE.md holds every R11 item, and NOTICE gains the Spec Kit section (R1-07).
- **Lenses.** *contract*: as above. *rust-host*: the only Rust change is in `crates/studio-core/tests/`, with no
  host, reader or file access to Spec Kit content, so the principle-II read rules are untouched. *frontend*: phase 3
  changes nothing under `packages/`, so this lens had nothing to judge. *ci-perf*: R1-01. The new checks fail closed,
  and no gate is skipped or weakened. *docs-hygiene*: R1-06 to R1-08, and hygiene is 0.
- **Scope.** Every changed path is in plan.md's phase-3 path list, apart from the opening docs commit (the relayed
  decisions), `layout.test.mjs` (key lists, explained in 250a90f) and the review evidence. The tasks.md ticks cover
  T024 to T037.

## Test quality

- **Scaffold (ea02c9b).** It adds only signatures that return no findings and exit 0, plus PROVENANCE.md with headings
  and the anchor. It has no behaviour and no test file. `tdd-check.json` shows the final tests exit 1 on the scaffold.
  On the base they are counted red (missing relative module).
- **Red (d656cd7, red-phase.log).** 15 check cases, 16 coherence cases, 1 derivation case, 15 no-copy cases, 10
  no-parse cases, the wiring case and the Rust fixtures class fail. Each fails for missing behaviour: missing model
  files, `no-copy: 0 findings` from the scaffold, the fixtures count floor at 0, and so on. The red commit also failed
  the repository's spawn-guard test and one runner self-test, because the new CLI spawns dropped the runner's hook.
  The green commit fixed the two spawns and gave the reason.
- **After red.** `git diff d656cd7..HEAD` touches four test files, and 250a90f explains each change. no-copy and
  no-parse now spawn with `process.env` minus `GIT_*`. "zero examples" asserts more (exit 1 on a copy without
  examples, then exit 2 at zero documents). `layout.test.mjs` updates its exact key lists. None is weaker.
- **Assertions.** Each case asserts exact exit codes, file and source names, and message text. Every "not flagged"
  case has a flagged control. There is no skip, only, conditional assertion or swallowed error. T025 to T029's listed
  cases are all present, including both rule-3 cases, the unknown situation or replacement, and the seq cases. The
  stock-checklist case tests a form that real output does not have (R1-02).

## Checks run

All ran on candidate ba9a15b (clean tree) with Node v22.24.0 (the repository pins 22.22.2, and pnpm warned).

| Command | Result |
|---|---|
| `pnpm contract:generate` | exit 0; `git status` clean afterwards |
| `pnpm contract:check` | exit 0; `validated 138 documents`; `no-copy: 0 findings (294 corpus files, 1735 Studio files, 189 stock-set files)`; `no-parse: 0 findings (4473 files searched, 6 raw trees)` |
| `pnpm test:contract` | exit 0; 457 tests, 457 pass |
| `pnpm hygiene` | exit 0; sync-check in sync; `hygiene: 0 finding(s)` |
| `pnpm test:scripts` | exit 0; 1624 tests, 1624 pass |
| `pnpm test:terminology` | exit 0; 15 tests, 15 pass |
| `pnpm lint` | exit 0 |
| `cargo fmt --all --check` | exit 0 |
| `cargo clippy --workspace --all-targets --frozen -- -D warnings` | exit 0 |
| `cargo test -p studio-core --test spec_kit_wire --frozen` | exit 0; 8 passed, including `every_fixture_document_round_trips_to_equivalent_json` |
| `node scripts/gate-proof.mjs local --only contract` | exit 0; `contract ok (planted exit 1, 262411 ms)`, 265 s wall |
| `cargo test --workspace` | not run; phase 3's only Rust change is the `spec_kit_wire` test, and `tdd-check.json` records the full suite green at 749ae47 (same code) |
| `tdd-check.sh 3` | not rerun (R1-03); the recorded result is `pass` |
| CI for phase 3's commits | not run; not observed (R1-01) |
| SC-005 manual replay | partly done by the implementer (init and E5 replayed; measurements.md). I compared the six situations with US3 scenario 5 and with the model (Contract fidelity); I did not regenerate |

## Earlier findings

This is round 1, so there is no earlier round of this phase. Phase 2's round-1 notes R1-01 and R1-02 (enum value sets
and required fields are not compared by the wire test) stay open as notes. This phase was not required to close them.
