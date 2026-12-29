---
analyzed_at: 2026-12-29T23:48:01Z
input_digest: sha256:eb1defe75c7d940692e45381dd745813d6e5168c6a7a22d8f368d30ffc2632a7
critical: 0
high: 1
medium: 1
low: 9
coverage: 100
---

## Specification Analysis Report

Feature: `specs/006-studio-core-follow-ups`. Inputs: spec.md, plan.md, tasks.md, research.md, data-model.md,
contracts/rust-api.md, quickstart.md and the constitution. Also read: the phase 3 review records
(`reviews/phase-3/`: `base.sha`, `tdd-check.json`, `check-final-tests-on-base.log`), `crates/studio-core/tests/parse_bound.rs`,
the contract tooling (`contracts/`, `scripts/contract/`, `contracts/spec-kitty/PIN.json`) and the kitty-core mission
records. This re-analysis is at `14de386f`, which records operator decisions R2-01 (a) and R2-02 (a') from phase 3
review round 2 in spec.md (FR-007, US5 scenario 1), plan.md (§ Operator decisions R2-01 and R2-02, § Risks "Leftover
parse thread"), research.md R6, data-model.md § Actual, contracts/rust-api.md § Host guidance and quickstart.md, and
adds the fix-round tasks T030-R2, T034-R2, T040-R2, T041-R2 and T042-R2. `.specify/extensions.yml` registers no
`before_analyze` or `after_analyze` hook.

**Consistency of the new text.** All seven artifacts give the same two refusals with the same detail strings
(`"alias node (*name)"`, `"more than 16 %TAG directives"`), the same limit (`MAX_TAG_DIRECTIVES = 16`, counted over the
whole stream, `%YAML` and reserved directives not counted), the same outcome (`Actual::Unparseable`, a final
mismatch), and the same rule that JSON-led documents skip the pre-pass. The alias definition is the same in plan.md
L265-275, research.md L158-166 and T034-R2: a `*` where a node starts, outside quoted scalars, comments and
block-scalar content, with names not resolved, anchors alone admitted and the merge key's `<<: *base` refused. Only the
lists of example positions differ (I17). Precedence ("the first offending construct in document order decides the
detail") is stated in plan.md L289-292, research.md L173 and T034-R2, and nothing tests it (U10). The spec's FR-007
sentence that generated bundles contain no alias states as fact what plan.md L293-300 calls an open point (I16).

**Fix-round tasks: test-first and base-buildable (scratch prototype).** I wrote T030-R2's two functions exactly as
specified, plus some probes, into scratch copies (`git archive`, a target directory of their own, removed afterwards):

- *Red commit (`14de386f` + the two functions):* both fail on their detail assertion in 0.00 s, with no abort, signal
  or build error. Every listed refused shape gives `Ok` or `"not YAML (unknown anchor …)"` / `"not YAML (… more than
  one document …)"`. Every regression guard holds on the red commit: the `*` shapes that are not aliases are `Ok`, and
  16 directives, with or without `%YAML 1.2`, give the same digest as `a: 1`. So the green change can satisfy them,
  because `yaml_serde` accepts `%YAML 1.2` with 16 handles. Test-first holds (constitution VIII), and the red goes in
  `tests/`.
- *Phase base:* the caller's premise is wrong. `parse_bound.rs` does **not** exist on the phase 3 base (`base.sha` =
  `6907b9e6`). It is one of the four new phase 3 binaries (`git diff 6907b9e6 HEAD --stat -- crates/studio-core/tests/`
  lists exactly `owner_scan_blocking.rs`, `parse_bound.rs`, `retry_drain.rs` and `spawn_transient.rs`). T030-R2 says
  this correctly, and the tasks.md rule "Existing tests" therefore does not bind it. I overlaid the four final files,
  with the prototype added, on `6907b9e6` and built `--test parse_bound`. The only error is the existing `E0432` at the
  `use` of `spawn_supervisor_with_hooks` / `SupervisorHooks`. A probe with a deliberate field error gave `E0609` next
  to it, which shows that rustc type-checks the new functions despite the `E0432`. The new code uses only `digest_of`,
  `ParseError.detail` and string constants, all of which exist on the base. `compileRed` condition 1 (unresolved items
  only) still holds, and so does condition 3 (the binary fails on the scaffold, which has no alias or `%TAG` refusal).
  T042-R2's expectation is reachable apart from the wording in I18.

**The planner's open point: does the served `/api/v1/openapi.yaml` contain aliases?** The risk is real, and nothing in
the repository can settle it. Evidence:

1. *The upstream YAML producer does emit aliases.* 7 of the pinned example files (`contracts/spec-kitty/mission-status/
   examples/WorkPackage.{actor-handle,actor-redacted,actor-structured,canceled,populated,provisional,with-prompt}.yaml`,
   pinned at `c4ae9879…`, tag `service-v0.1.0-rc.5`) carry `actor: &id001` and `actor: *id001`. That is PyYAML's
   default `Dumper`, which writes `&idNNN` for a Python object that appears twice. Here the same `actor` dict is used at
   the top level and in each `history` entry. So the upstream toolchain dumps Python objects with aliases left on.
2. *A bundled contract is full of shared objects.* The pinned sources hold 300 `$ref`s, many to the same target:
   `Problem.yaml` 20 times, `MissionId.yaml` 16, `ActorHandle.yaml` 15, `WpId.yaml` 13, `StatusLane.yaml` 11,
   `ArtifactRefusal.yaml` and `ArtifactPath.yaml` 7 each. A dereferencing bundler typically inlines one shared object
   per target. This repository's own `json-schema-ref-parser` `dereference` (`scripts/contract/generate.mjs` L198-203)
   does so, and so do the common Python resolvers. If the service dumps such a tree with PyYAML's default `Dumper`, or
   with the JS `yaml` package's default `aliasDuplicateObjects`, the served document has an alias at almost every
   repeated `$ref`. Every start check then ends as `Unparseable { detail: "alias node (*name)" }`, which is a final
   mismatch (no retry, the start fails).
3. *Nothing in the repository shows what the service serves.* `contracts/` holds only the vendored source files and a
   JSON bundle generated here. The drift tooling (`scripts/contract/remote.mjs`, `verify-remote.mjs`, `drift.mjs`) uses
   `git fetch` on the contract repository and never requests the served endpoint. `PIN.json` records file hashes, not a
   served format or digest. `vendor/` holds only `ocelle`. The kitty-core mission's own assumption
   (`kitty-specs/kitty-core-01M50D10/spec.md` L310) says it is "not yet known upstream" whether the service serves one
   bundled document or the root index file with relative references. Both test servers (`studio-stub`,
   `studio-fake-service`) serve this repository's JSON bundle, so no test here would see an aliased upstream document.
4. *Limits of the risk.* If the service serves the vendored root `openapi.yaml` unchanged (no alias, but unresolved
   `$ref`s), the check is already a mismatch for a different reason (the known gap tracked as legacy#22). If it serves
   JSON, or YAML from a dumper with aliases off (`yaml.SafeDumper` with `ignore_aliases` overridden, or `json.dumps`),
   R2-01 changes nothing. The decision turns a working start into a permanent mismatch only when the service serves a
   *bundled YAML document dumped with aliases on*. That is the configuration the example files make plausible.

Severity: HIGH (I16). It is not CRITICAL: no constitution principle is violated, and the decision is the operator's
(IX). But the spec states the premise as a fact while the plan says it is unknown, and the failure mode is total (no
start against such a service).

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I16 | Inconsistency | HIGH | spec.md:L282-283 (FR-007); research.md:L173-174; contracts/rust-api.md:L38-39; plan.md:L293-300 | FR-007, R6 and the host guidance state as fact that "Generated contract bundles contain no alias", while plan.md records this as an unconfirmed open point. The repository contradicts the generality: the upstream examples are PyYAML-dumped with `&id001`/`*id001`, and the bundle has many repeated `$ref` targets (Problem.yaml ×20, MissionId ×16, ActorHandle ×15). Nothing shows the served serialisation (see the evidence above). If the service serves bundled YAML with aliases on, every start check is a final mismatch. The contracts sentence "a service that hand-writes its contract serves it without aliases" reads as a fact about services, not as guidance. | Reword the three sentences as an assumption that names the open point (e.g. "assumed: the served bundle is JSON or alias-free YAML; plan.md § Operator decisions R2-01 and R2-02, open point"). Add the operator's confirmation as an explicit gate for phase 3 approval (a line in T042-R2 or the phase 3 acceptance), and record the fallback if the service does emit aliases (e.g. option (b) or (c) of R2-01). |
| C3 | Coverage | MEDIUM | tasks.md:L485-493 (T030-R2 item 1); plan.md:L265-269; research.md:L161-164 | The refused-shape list covers a block value, a block sequence entry, a flow entry after `,`, a flow-map value, an explicit key, a merge key, after `---`, an undefined alias and the R2-01 shape. Positions the definition covers but nothing tests, each `Ok` today on `14de386f` (prototype): an implicit block key (`a: &x k\n*x : 1\n`), a compact nested entry (`a: &x 1\nb:\n- - *x\n`), and a flow entry on a continuation line (`a: &x 1\nb: [1,\n  *x]\n`). A pre-pass that misses multi-line flow context passes T030-R2 and still admits the R2-01 blowup written as `b: [\n*a,\n*a,…]`. There is also no false-positive guard for a `*` that starts a continuation line of a plain scalar (`a: foo\n  *bar\n` is `Ok`, value `foo *bar`), which a line-start-based scan would refuse. | Add the three shapes to the refused list and `a: foo\n  *bar\n` to the guards. All four are under 1 kB, and the refused ones fail on the red commit (they are `Ok`). |
| I17 | Inconsistency | LOW | tasks.md:L506-510 (T034-R2); plan.md:L266-268; research.md:L161-163 | The example alias positions differ. T034-R2 adds "after a tag", which plan and R6 lack (`b: !!str *x` is a `yaml_serde` error anyway, "did not find expected key"). It leaves out the merge key that plan, R6 and T030-R2 name, although the merge key is covered as "a mapping value". | Use one list in all three, or have T034-R2 cite plan.md's list. |
| U10 | Underspecification | LOW | plan.md:L289-292; research.md:L173; tasks.md:L512-514 (T034-R2) | "The first offending construct in document order decides the detail" is specified, but T030-R2 has no case for it, so a pass that checks nesting first everywhere would pass. | Add one pair to T030-R2: an alias before 129 nesting levels gives `ALIAS` (it fails on the red commit with `TOO_DEEP`), and 129 levels before an alias gives `TOO_DEEP`. |
| C4 | Coverage | LOW | tasks.md:L499-501 (T030-R2 item 2); plan.md:L277-278; research.md:L168 | The `%TAG` guards (`  %TAG` inside an indented block scalar, and `# %TAG` comments) never start at column 0, so a pass without quoted or block-scalar tracking passes them, and the exclusions are untested. The only column-0 `%TAG` that libyaml does not read as a directive is inside a multi-line quoted scalar (probe: `--- "abc\n` + 16,000 column-0 `%TAG` lines + `"` is `Ok`, 8 ms). After a top-level block-scalar header, libyaml reads a column-0 `%TAG` as a directive (probe: `--- |\n%TAG…` and `--- |\ntext\n…` both end the document, "more than one document"), so "outside block-scalar content" is never what decides at column 0. That is harmless, but "which is where libyaml's scanner reads a directive" overstates it. | Replace or extend the guard with a multi-line double-quoted scalar holding 17 column-0 `%TAG` lines, which must not be refused with `TAGS`. Optionally reword plan/R6 to say that column-0 lines are counted except inside quoted scalars. |
| I18 | Inconsistency | LOW | tasks.md:L541-544 (T042-R2); tasks.md:L456-458 (T042); reviews/phase-3/tdd-check.json | T042-R2 expects "the same base and scaffold results as T042 (E0432 only, in the four new binaries)". The recorded base run shows `E0432` only in `spawn_transient.rs`, because cargo starts no new target after the first one fails ("build failed, waiting for other jobs to finish"). The four-binary wording does not match the evidence and may not be reproducible. "failing on the detail assertion, not on a panic" is also loose, because a failed `assert!` is a panic. | Say "build errors only `E0432`, only in new binaries (cargo may stop after the first)". Say "not an abort, a signal or a build error" instead of "not on a panic". |
| C5 | Coverage | LOW | spec.md:L155-156 (US5 scenario 1, "whatever its size"); tasks.md:L524-528 (T041-R2) | No automated test covers a large alias document through the start path, which is the production abort the review found. Only the T041-R2 example measures it. A green-side regression case in `parse_bound.rs` would also run on the scaffold in `tdd-check.sh` check 3 and could exhaust memory there, so leaving it out is defensible. The pre-pass refuses at the first alias whatever the size. | Accept the example evidence and say so in T041-R2 or the fix note. A test at size would need a memory bound on the scaffold run. |
| I19 | Inconsistency | LOW | research.md:L400 (R11 leftover-parse row) vs research.md:L192-195 (R6); crates/studio-core/README.md:L84-92 | R6 now says that aliases and `%TAG` are closed, while the R11 row still says "**Not bounded by the pre-pass**", and so does the crate README's known limit. These are pending edits of T041-R2 and T040-R2, which name them. | None beyond T040-R2 and T041-R2. Check that both edits land in the fix round. |
| U9 | Underspecification | LOW | tasks.md:L353-368 (T029); research.md R5 Test; quickstart.md:L51 | Carried forward unchanged: T029 asserts only the total after `stop()` (3), which merges US5 scenarios 4 and 7. | Optional: also assert `count == 2` after the drained `Stopped`. |
| A2 | Ambiguity | LOW | research.md:L133-135 (R6) | Carried forward unchanged: "over-counts" (L133) and "a lower bound on true YAML depth" (L135) read as contradictory. | Reword L135 to "not an upper bound". |
| I6 | Inconsistency | LOW | research.md:L206 (R6 Tests case 3); quickstart.md:L52; tasks.md:L380-381 (T030 case 3) | Carried forward unchanged: only T030 carries the qualifier "starts at column 0 and has no other block indicator" for the admitted 128-level line. | Add the qualifier to R6 case 3 and to the quickstart row. |

### Previous findings, one by one

| ID (sev.) | Status | Evidence |
|----|--------|----------|
| I7 (LOW) | **Resolved** | The R11 leftover-parse row (research.md L400), filled by T041, now lists flow nesting and compact levels "repeated to 4 MiB" and notes that the staircase is 1.41 MB, "two fit in 4 MiB". |
| U9, A2, I6 (LOW) | Unchanged | Carried forward above. `14de386f` does not touch their evidence. |
| U8, I14, I15, I8–I13, U5–U7, A1, I5, C1, C2, I1–I4, U1–U4 | Resolved or decided earlier; unchanged | `14de386f` touches none of their evidence. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 route-classification | Yes | T002, T003, T005, T006, T010, T011 | phase 1 approved |
| FR-002 digest-is-unavailable | Yes | T014, T015, T019 | |
| FR-003 pin-unreadable-kind-and-docs | Yes | T014, T015, T019, T023, T024, T025 | |
| FR-004 stream-generation | Yes | T014, T016, T021, T023, T024, T025 | |
| FR-005 terminal-state-after-panic | Yes | T002, T004, T007, T008, T010, T011, T012 | phase 1 approved |
| FR-006 retry-drain | Yes | T029, T036, T041 | U9 optional |
| FR-007 parse-bound (nesting, aliases, `%TAG`) | Yes | T030, T034, T035, T040, T041; T030-R2, T034-R2, T040-R2, T041-R2, T042-R2 | I16 (premise), C3, U10, C4 (test gaps) |
| FR-008 owner-scan-off-worker | Yes | T027, T028, T031, T037, T041 | D2 |
| FR-009 transient-spawn-retry | Yes | T028, T032, T038, T039 | D2 |
| FR-010 supervisor-pin-mapping | Yes | T015, T020 | |
| FR-011 loopback-refuses-port-0 | Yes | T014, T017, T018, T022 | D1 |
| FR-012 scratch-and-claim-dirs | Yes | T043, T044, T047, T048, T051 | D3 |
| FR-013 fake-out-of-release | Yes | T009, T045, T046, T048, T051, T053 | |
| FR-014 no-dependency-on-tests | Yes | T043, T047, T053 | D3 |
| FR-015 no-unread-logs | Yes | T045, T049 | |
| FR-016 readiness-race-integration | Yes | T050, T052 | |
| FR-017 red-first-evidence | Yes | T013, T026, T042, T030-R2, T042-R2, T053 | fix-round red base-buildable (prototype) |
| FR-018 phase-1-holds-FR-001-FR-005 | Yes | T001–T013 | |
| SC-001 items-traceable | Yes | item table, T053 | |
| SC-002 panic-terminal-1s | Yes | T004, T012 | |
| SC-003 parse-4MiB-budget | Yes | T030, T041, T041-R2, T042-R2 | C5 (alias shape at size: example only) |
| SC-004 owner-scan-50ms | Yes | T031, T041 | |
| SC-005 no-test-binaries-release | Yes | T053 | |
| SC-006 double-retry-one-discovery | Yes | T029, T041 | U9 optional |
| SC-007 hosts-no-copied-table | Yes | T003 | |
| SC-008 readiness-race-100 | Yes | T050, T052 | |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `RouteMatch.Read.operation_id` | data-model.md § RouteMatch | T002, T006 | consistent |
| `DegradedReason.SupervisorPanicked` | data-model.md § DegradedReason | T002, T004, T007, T008 | consistent |
| `Digest.is_unavailable` | data-model.md § Digest | T014, T019 | consistent |
| `Actual.PinUnreadable.detail` | data-model.md § Actual | T014, T019, T020 | consistent |
| `Actual.Unparseable.detail` (pre-pass details) | data-model.md § Actual (L39-48) | T030, T034, T030-R2, T034-R2 | consistent: the three detail strings match in data-model, plan, R6, contracts, quickstart and tasks |
| `ChangeStream.endpoint` / `ChangeStream.generation` | data-model.md § ChangeStream | T014, T021 | consistent |
| `ServiceEndpoint.loopback` | data-model.md § ServiceEndpoint::loopback | T014, T017, T022 | consistent |
| `SupervisorHooks.ownership_probe` | data-model.md § SupervisorHooks and spawn_supervisor_with_hooks | T028, T031, T037 | consistent |
| `SupervisorHooks.spawn_fault` | same | T028, T032, T038 | consistent |
| `SupervisorConfig.hooks` | removed by D2 | — | no task or artifact still names it |

**Constitution Alignment Issues:** none. VIII: the fix round commits its red test alone in `tests/` before the change.
The prototype shows that it fails on assertions at the red commit and adds no build error on the phase base. The
decisions carry the operator and the relaying session, as D1 to D3 did. III: no file under `contracts/` changes. IX:
the alias premise (I16) is left to the operator, not resolved here. VII: this report names no absolute or temporary
path. The scratch copies lived outside the repository and were removed.

**Unmapped Tasks:** none. The five `-R2` tasks map to FR-007 (and FR-017 and SC-003 for T042-R2). Their lines match the
task-line pattern of `phase-paths.mjs` and `story_phase_table` (`T[0-9]+`), so they count as open phase 3 tasks.

**Metrics:**

- Total Requirements: 26 (FR-001 to FR-018, SC-001 to SC-008)
- Total Tasks: 57 active (T001 to T053 with T033 removed, plus T030-R2, T034-R2, T040-R2, T041-R2, T042-R2)
- Coverage %: 100
- Ambiguity Count: 1
- Duplication Count: 0
- Critical Issues Count: 0

### Next Actions

- No CRITICAL finding. One HIGH (I16): before the phase 3 fix round is approved, reword FR-007, R6 L173-174 and the
  contracts host guidance so that "generated bundles contain no alias" is an assumption that points to plan.md's open
  point. Have the operator confirm what `/api/v1/openapi.yaml` serves (JSON, or YAML with aliases off), or choose the
  fallback. This is a manual spec/plan edit, or `/speckit-specify` with refinement for FR-007.
- MEDIUM (C3): edit tasks.md T030-R2 by hand to add the implicit-key, compact-nested and multi-line flow alias shapes
  and the plain-scalar continuation guard. They are cheap and red on the current code.
- LOW: U10 (a precedence pair), C4 (a quoted-scalar `%TAG` guard), I17 (one position list), I18 (T042-R2 wording) can be
  folded into the same tasks.md edit. C5 and I19 need no change beyond the existing T040-R2 and T041-R2. U9, A2 and I6
  can wait.
- With I16 and C3 addressed, the fix round can start: T030-R2 is test-first and base-buildable as written.
