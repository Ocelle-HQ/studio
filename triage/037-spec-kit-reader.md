---
triage: 037
issues: [34, 236]
decision: mission
class: cross-runtime-contract
areas: [contract, rust-host, lit, svelte, security, ci-perf, docs-hygiene]
target: "spec-kit-reader"
in_scope: [34, 236]
out_of_scope: [32, 35, 36, 37, 38, 39, 40, 20, 21, 22, 76, 80, 84, 233, 61]
semver: minor
spec_prompt: "Mission 037 (#34, with #236; triage 037): a Rust Spec Kit reader and watcher in its own crate under crates/, the one adapter amended principle II allows, that turns a Spec Kit repository into documents of the read model on main (contracts/spec-kit/read-model, studio_core::spec_kit structs, stage-derivation table binding) — feature location from .specify/feature.json or specs/, lenient parsing with tasks.md and checklists structural and partial results plus unknown entries instead of errors, workflow runs from .specify/workflows/runs/ (the specify --json path only if the spec pins it), a debounced watcher that survives atomic saves and emits feature-scoped change events with the contract's seq and reset rules, the limits of #34 (size and count caps, no symlink out of the repository, no execution, read-only opens), schema validation before a document is served, snapshot tests over 018's six fixture situations plus damaged, binary, huge and symlink cases, the watcher latency measured at the crate boundary; any field the reader needs that schema 0.1 lacks is a contract bump on both sides (constitution III); the wire test also compares enum value sets and requiredness (#236); no host, IPC, dashboard route, project detection or screen (those follow 016, 017 and #35)."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2027-01-02T13:14:35Z
---
# Triage 037: Spec Kit reader and file watcher in Rust (#34), with the wire-test follow-up (#236)

Mission number: the operator assigned 037 for this triage and its branch (`claude/037-spec-kit-reader`). Triage 018
had reserved 019 for #34. That number is not used here: `ops/` already holds two records numbered 019
(`019-review-integrity-round-glob`, `019-sonar-generated-exclusions`), and #61 tracks such collisions. The
record number is the mission number, as in triage 018 and 034.

## Issues read

- **#34** "Spec Kit: reader and file watcher (Rust)" (open; labels `hosts`, `spec-kit`; no comments, no linked pull
  request; part of #32, depends on #33). It asks for:
  - a Rust crate (for example `crates/speckit-reader`) that both hosts use through the core's host plumbing;
  - finding features through `.specify/feature.json` (`feature_directory`) or `specs/`, with sequential, timestamped
    and other folder names;
  - lenient parsing: Markdown passed through with a heading outline; `tasks.md` and the checklists parsed
    structurally; a broken structure gives a partial result and an "unparsed" note, never an error;
  - workflow runs from `.specify/workflows/runs/<run_id>/`, or from `specify workflow status --json` when the CLI is
    installed, recording which one was used;
  - a debounced watcher over the feature directory, `.specify/memory/` and the run state, emitting feature-scoped
    changes, and surviving atomic saves;
  - limits: caps on file size and file count, no symlink out of the repository, no execution, read-only opens;
  - the dashboard serving the model over its same-origin API under #21's rules.
  - Acceptance: snapshot tests over every fixture of #40; partial result and note for truncated, binary and huge
    files; a `tasks.md` change "reaches the screen" as one scoped change within 250 ms at p95; a symlink test.
- **#236** (open, no labels, no comments): `crates/studio-core/tests/spec_kit_wire.rs` compares only field sets. It
  should also fail on enum value drift and on required vs optional drift, test-first with a red case for each. Its
  body names "mission 019's design, or a small op" as the home.
- **#233** (open, no labels, no comments): the contract gate and proof leg on main exceed the budgets in
  `docs/ci.md`.
- **#35** (open, `spec-kit`): project-kind detection, client choice in the shell, "the desktop host opens either
  kind; the dashboard host serves one project, of either kind", reader-specific degraded banner.
- **#32** (open epic): parent. Its acceptance needs a Spec Kit repository opening in either host.
- **#33** (closed by PR #126, landed as `b6ac2c72`): the read model.
- **#40** (open): the version range, presets and the larger corpus; depends on #34.
- **#20**, **#21**, **#22**, **#36**–**#39**, **#76**, **#80**, **#84**, **#99** (closed), **#61**: titles and
  state read.
- **PR #127** (open): 016's design pull request (desktop host).

Also read: the constitution (1.2.0, principle II as amended by 021 and 029); `triage/018`, `triage/021`,
`triage/034-kiblet-new-actions.md`; `specs/018-spec-kit-read-model/spec.md` (FR-002 to FR-006, FR-019, FR-020),
`research.md`, `adr/0001-spec-kit-client-port.md`; `contracts/spec-kit/README.md` and the schemas;
`crates/studio-core/src/spec_kit.rs`; `scripts/spec-kit-contract/no-parse.mjs`; PR #126's "Known limits";
`classes.json`; the branches `claude/w2-design-hosts-016`, `claude/w2-design-hosts-017`, `claude/031-ocelle-base`
and `claude/034-apps-story-suites` (their triage records, specs and changed paths against main).

## Related work found

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| Mission 018 (`b6ac2c72`, #33) | landed | base, done | The schema in `contracts/spec-kit/read-model/` (0.1, 8 operations, change stream with seq and reset), the normative `stage-derivation` table, `studio_core::spec_kit` serialization-only structs, `spec_kit_wire.rs`, the six fixture situations with their raw `specify init` trees (Spec Kit 1.4.8), the `SpecKitClient` port and stub. FR-019 stores the raw trees "for 019's reader tests"; FR-020 kept every reader, watcher, host route and crate out. |
| Constitution II | governing text | settled | Amended by 021 (#99, closed): "only the Spec Kit reader adapter reads, watches and calls the `specify` CLI's documented `--json` verbs for a project's `.specify/` directory and feature folders, read-only, and never executes the project's content." No amendment is needed. |
| `scripts/spec-kit-contract/no-parse.mjs` | 018 gate | to change | Fails when a file outside its allow-list names the raw trees. The reader's tests must be added to the allow-list, on purpose and in review. |
| #236 | open issue | in scope | The reader is the first producer of the 018 structs. A contract bump in this mission is where a dropped enum value or a loosened required field would slip through. |
| Mission 016 (PR #127, branch `claude/w2-design-hosts-016`) | in progress (phase 3 base recorded) | later consumer; path overlap | Desktop host. Phases 3 to 5 bring the desktop crate, the IPC contract (`contracts/ipc.md`) and the web adapter, all shaped for `MissionStatusClient`. None of it is on main: `apps/desktop/src-tauri/src/main.rs` is a 3-line placeholder. The branch also edits `Cargo.toml`, `Cargo.lock` and `crates/studio-core/`; a new workspace member merges against that. It mentions Spec Kit nowhere outside logs. |
| Mission 017 (branch `claude/w2-design-hosts-017`) | design, tasks approved | later consumer | Dashboard host: proxies only the Mission Status contract's GET paths through `forward()`. A reader-served Spec Kit API is a new, in-process route family outside that proxy, so it changes 017's route and Origin rules. `apps/dashboard/server/src/main.rs` is a placeholder on main. No Spec Kit mention. |
| Mission 031 (branch `claude/031-ocelle-base`) | in progress | no overlap | Mission-ui on Ocelle tokens. It touches `packages/mission-ui/` but not `src/contract/`. A contract bump here regenerates `spec-kit.types.generated.ts` there; a textual merge at most. |
| Mission 034-apps-story-suites (branch `claude/034-apps-story-suites`) | design, tasks approved | tooling dependency | Scopes the story-test cargo suite to `default-members`. The new crate must be a default member, or its tests stay out of the phase suite. Its record number collides with `triage/034-kiblet-new-actions.md` on main (#61). |
| #35 | open issue | out of scope; should gain the wiring | Detection and client selection, and both hosts opening either kind. Its acceptance already needs the desktop host. See "Scope". |
| #40 | open issue | out of scope | Extends 018's corpus and adds the version range and scheduled job. Its acceptance re-runs this mission's snapshot tests over the larger corpus. |
| #36–#39 | open issues | out of scope | Screens on the stub. #39 also depends on #34 for live runs. |
| #76 | open issue | adjacent | Discovers `specify` independently. Affects the CLI path of the workflow runs. |
| #84, #80 | open issues | out of scope | Dual-marker choice; tool health in the dashboard. |
| #233 | open issue | out of scope | A CI budget issue on main, a `ci-perf` and CI change of its own. This mission measures its contract-leg cost against main at its base, as 018 did. |
| #22 | open issue | out of scope | Real Mission Status service. Nothing to do with Spec Kit. |
| #61 | open issue | out of scope | Numbering collisions. |

## Decision and class

**mission, class `cross-runtime-contract`.** The work adds new runtime behaviour, a new crate and the only adapter
that may read another tool's files. It has several design questions: crate placement and dependency direction, the
watcher, the CLI path, and the fields the schema lacks. That is not an op.

The class is `cross-runtime-contract` and not `architectural`:

- The reader is the producer of the `contracts/spec-kit/` documents. Schema 0.1 lacks at least two things #34 asks
  for:
  - the heading outline of a Markdown document (`DocumentContent` has none);
  - which source the workflow runs came from (`WorkflowRunList` has none).
- Either the spec drops them or the contract moves to 0.2. Under the contract's version policy, 0.2 is a breaking
  change. Under constitution III it changes the schema, the Rust structs, the examples and fixtures, and the
  generated TypeScript in `packages/mission-ui/src/contract/` and `packages/mission-shell/src/contract/` together.
- The class brings Architect Andy's reviews anyway, which the new crate and its dependency edge need.

**Areas:**

- `contract`: a possible schema bump, the wire test (#236) and the `no-parse` allow-list.
- `rust-host`: the crate, `Cargo.toml` and `Cargo.lock`.
- `lit` and `svelte`: the generated types and constants if the contract bumps. If the spec keeps 0.1, these lenses
  only confirm nothing changed there.
- `security`: the trust boundary. This covers the symlinks, the caps, no execution, read-only opens, how `specify` is
  resolved, and new crates (a watcher) under the 14-day age rule.
- `ci-perf`: the 250 ms p95 latency, watcher tests on the CI runners, and the contract-leg cost (#233).
- `docs-hygiene`: fixtures and evidence, redaction.

**Semver `minor`:** additive for users; the crate is `publish = false`.

## Scope

**Question 1: what of #34 is done on main.** 018 delivered:

- the target model, the stage derivation the reader must follow, the Rust structs, a base corpus of six situations
  with raw trees, and the port and stub the screens use.

None of #34's own scope is done:

- no crate;
- no feature location;
- no parser;
- no workflow-run reading;
- no watcher;
- no limits;
- no dashboard route.

No Rust file under `crates/` or `apps/` opens a `.specify` path or a feature folder: the only hits for `.specify`, `feature_directory` and `tasks.md` are the `Project.feature_directory` field of `spec_kit.rs` and test comments (grep on `b6ac2c72`). 018's FR-020 forbade reader code.

**Question 2: host plumbing.** *Decided: the crate and its tests only.* Host and dashboard wiring stay out of this
mission. The reasons:

- Neither host exists on main. Desktop and dashboard are 3-line placeholders.
- 016's IPC contract and web adapter (phases 3 to 5) and 017's proxy are designed for `MissionStatusClient` only.
  Wiring a Spec Kit provider into them changes their contracts and route rules while both are in flight.
- Client selection per project kind is #35's scope, and #35's acceptance ("opens in the desktop host") already
  depends on 016.

*Where the wiring is tracked:*

- The recommended place is #35 (the mission after this one). Its triage must gain these from #34:
  - the Tauri command and channel adapter of `SpecKitClient`;
  - the dashboard's same-origin, `GET`-only, loopback Spec Kit routes under #21's Host and Origin rules;
  - the end-to-end latency to the screen.
- The other option is a new issue the operator files. This record cannot file it.
- Either way, this mission's pull request says "Refs #34", not "Closes #34". #34 stays open until its dashboard
  bullet and its "reaches the screen" acceptance are met by the wiring mission.
- The operator may want to note this on #34 and #35.

**In scope (#34, reader part, and #236):**

1. **A new crate under `crates/`**, the principle II reader adapter. The plan records its name (following 005's
   `studio-*` names), and whether it depends on `studio-core` for the structs or the structs move. It is a
   workspace default member. It exposes a Rust API for the reads of the 8 operations and a change stream, for the
   hosts to call later.
2. **Feature location** from `.specify/feature.json` or `specs/`, with sequential, timestamped and raw folder names.
3. **Lenient parsing.** Documents are passed through under `DOCUMENT_TEXT_CAP`. `tasks.md` and the checklists are
   parsed structurally. A stage comes only from the `stage-derivation` table. A broken structure gives a partial
   result plus `UnknownEntry` values, never an error.
4. **Workflow runs** from `.specify/workflows/runs/`. The `specify … --json` path only if the spec pins the verb as
   documented at the corpus version and resolves the binary outside the repository. Otherwise files only, and the
   CLI path goes to #76's follow-up.
5. **A watcher** that is debounced, survives atomic saves and emits feature-scoped `ChangeEvent`s with the
   contract's seq and reset (`gap`, `overflow`) rules.
6. **Limits:** size and count caps, no symlink out of the repository (including via a symlinked feature directory
   or `feature.json`), no execution, read-only opens.
7. **Schema validation** of every document before it is served (018 research R9).
8. **Tests:**
   - snapshot tests over 018's six situations;
   - truncated, binary, huge, damaged and symlink cases;
   - the watcher latency at the crate boundary (file change to emitted event, p95 ≤ 250 ms);
   - red first, in `tests/` (constitution VIII).
9. **A contract bump** to 0.2 on both sides, only for the fields the spec decides the reader needs (outline,
   run source, an "unparsed" note if `UnknownEntry` is not enough).
10. **#236:** enum value sets and requiredness compared with the schema, a red case each. This lands before any
    contract bump.

**Question 3: related issues and lanes.**

- **In scope:** #34 (reader part), #236.
- **Out of scope:**
  - #32: the epic, parent.
  - #35: next mission; it gains the wiring.
  - #36 to #39: screens.
  - #40: the corpus extension. #34's "every fixture in #40" is read as "every fixture on main", and #40's acceptance
    re-runs these snapshot tests.
  - #20, #21, #22: hosts and the real service.
  - #76, #80, #84: the settings epic.
  - #233: a separate CI change, triaged on its own.
  - #61: numbering.
- **Lanes:**
  - 016 and 017 are the later consumers, not overlaps. The only shared paths are `Cargo.toml`, `Cargo.lock` and
    possibly `crates/studio-core/`.
  - 031 has no overlap beyond regenerated types.
  - 034-apps-story-suites decides how the cargo suite finds the new crate.
  - No lane covers Spec Kit reading, so this is not a fold.

## Risks and open questions

For the spec. Recommendations are marked and are not decisions.

1. **Contract bump or not.** *Recommended:* the spec decides field by field whether the outline, the run source and
   an "unparsed" note need schema fields or fit `UnknownEntry` and `Evidence`. Any bump goes to 0.2 with the
   CHANGELOG, the generated types and the stub fixtures in the same change.
2. **Crate placement and dependency direction.** The reader needs `studio_core::spec_kit`. The hosts will depend on
   both. `studio-core` must not depend on the reader unless the plan argues it. Architect Andy reviews this.
3. **The `specify` CLI.** It is unclear whether `specify workflow status --json` is a documented verb at 1.4.8; the
   corpus has no evidence of it. Resolving `specify` from `PATH` could pick up a binary inside the repository,
   which principle II forbids ("never executes the project's content"). *Recommended:* files only unless both are
   proven.
4. **Latency on CI.** A file-event p95 of 250 ms can be flaky on shared runners and differs between Linux, macOS
   and Windows watchers. The spec states where it is measured and on which runners; the wiring mission measures the
   screen leg.
5. **Supply chain.** A watcher crate (and its platform backends) must pass the 14-day age rule with exact pins.
6. **`no-parse` allow-list.** Opening it to the reader's tests is intended, but it weakens an 018 guard. The
   `contract` lens checks that only the reader's test paths are added.
7. **Landing order.** This mission does not wait for 016 or 017. It merges against 016's `Cargo.toml` and
   `Cargo.lock` edits, and against 034-apps-story-suites' cargo-suite rule if that lands first.
8. **#233.** A contract bump and new Rust tests add to legs that are already over budget. Budgets are relative to
   main at the phase-1 base, as in 018.
