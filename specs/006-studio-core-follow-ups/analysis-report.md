---
analyzed_at: 2026-12-30T00:56:21Z
input_digest: sha256:bfc6befa66c73bebe1d820feee18d9431f4b543e4a9c4b22855354affc574446
critical: 0
high: 2
medium: 0
low: 6
coverage: 100
---

## Specification Analysis Report

Feature: `specs/006-studio-core-follow-ups`. Inputs: spec.md, plan.md, tasks.md, research.md, data-model.md,
contracts/rust-api.md, quickstart.md and the constitution. Also read: `crates/studio-core/src/contract.rs` and
`tests/parse_bound.rs` at HEAD, the `yaml_serde` 0.10.7 sources (`src/loader.rs`, `src/de.rs`,
`src/libyaml/parser.rs`), the libyaml-rs 0.3.0 manifest and API, `scripts/supply-chain/check.mjs`,
`.github/security-age-exceptions.json`, `tooling/speckit/governance/classes.json`, the triage record and
`reviews/phase-3/{base.sha,scaffold.sha,route.json}`. This re-analysis is at `7d0b7ead`. That commit replaces the
textual span rules of R2-01 (b) with the operator's refinement: an events-only libyaml-rs 0.3.0 pass after the textual
nesting and `%TAG` checks, `ALIAS_EXPANSION_CAP = DOCUMENT_CAP / 2 * 3` = 6,291,456 node events, detail
`"alias expansion over 6291456 events"` (plan.md § Operator decisions R2-01 and R2-02, L284-389).
`.specify/extensions.yml` registers no `before_analyze` or `after_analyze` hook.

**Consistency of the new text.** spec.md FR-007, plan.md, research.md R6, data-model.md § Actual, contracts/rust-api.md
§ Host guidance, quickstart.md and tasks.md give the same cap, detail string, strict "over" comparison, check order
and stop rules. No artifact still names the byte budget (`4194304 bytes`) or the span rules except where it records
them as withdrawn. Counting the events of the parser `yaml_serde` uses removes the whole class of textual
misreadings: U11 to U14 and C6 are resolved by design. Two gaps remain, both in what the count measures, not in how
it reads YAML:

- *Name resolution* matches `yaml_serde`'s loader at alias time but not at replay time (I23).
- *An event is not a unit of cost*: an alias to a long scalar is counted 1 but copies the whole scalar (U15).

Each gap is an unbounded bypass of the bound R2-01 is for, and each was shown on a document within `DOCUMENT_CAP`.
Neither is CRITICAL: no constitution principle is violated, and the operator's choice of (b), refined, stands (IX).

### `yaml_serde` 0.10.7 against the counter, point by point

| Point | `yaml_serde` (source) | plan.md | Verdict |
|-------|-----------------------|---------|---------|
| Parser setup | `Parser::new` (`libyaml/parser.rs` L67-81): `yaml_parser_initialize`, `set_encoding(UTF8)`, `set_input_string` over the bytes it gets. `contract.rs` L187 passes `bytes` with the BOM | same calls, same bytes, BOM included (L311-314) | matches |
| Stop at document end | `loader.rs` L78: `DocumentEnd` returns the document; `StreamEnd` likewise (L69-77) | admits at the first `DocumentEnd` or `StreamEnd` | matches. The second document is loaded (linear, no replay) and refused with `MoreThanOneDocument` (`de.rs` L143-147) |
| libyaml error | `loader.rs` L61-66: stops, `document.error` set, events so far kept and replayed first (`de.rs` L132-142) | stops and admits; replay bounded by what was counted | matches |
| Unknown alias | `loader.rs` L79-85: `UnknownAnchor`, stops, earlier events replayed | stops and admits (I21 rationale corrected) | matches |
| Anchor id | `id = anchors.len()`, then `anchors.insert(anchor, id)` (overwrites a reused name's id), then `aliases.insert(id, events.len())` (L86-112) | `id = names.len()` before the insert, `names.insert`, slot pushed or overwritten | matches, including P8 (`e: *a` names `d`) and P8b (an `Open` slot) |
| Alias resolution | name to id **at alias time** (`anchors.get`, L79); id to node **at replay time**, through the final `document.aliases` (`de.rs` L486, `self.document.aliases.get(pos)`), which a later anchor may have overwritten | both steps at alias time: `names[name]`, then `slots[id]` (L323-324) | **differs (I23)** |
| Replay cost | `jump` replays the target's events. Every scalar is deserialised into a fresh `serde_json::Value::String` (a copy of its bytes), and so is every mapping key | a scalar counts 1 whatever its length (L325-326) | **under-counts bytes (U15)** |
| Merge key | no merge for a `serde_json::Value`, `<<` stays a key | counts like any alias | matches |

### Probes (scratch builds outside the repository, removed afterwards; `yaml_serde` 0.10.7 and libyaml-rs 0.3.0 as locked; a counter written exactly as plan.md L311-348 and T034-R2 define it; release; `ulimit -v` 4 GB; peak = `VmHWM`)

| Probe | Document | Counter (plan.md) | `yaml_serde` |
|-------|----------|-------------------|--------------|
| P30 | `x: &a 1\ny: &a 2\np: [*a, *a]\nw: &g [1, 2, 3, 4, 5]\n` | admits, total 2 | `Ok`, **`p` = `[[1,2,3,4,5],[1,2,3,4,5]]`**: both aliases replay `w`, which is defined after them |
| P31 | the same with 200,000 aliases in `p` and 2,000 items in `w` (804 kB) | admits, total 200,000 (3 % of the cap) | **`memory allocation of 73728 bytes failed`**, process aborted |
| P32 | `head()` + `r1: &a0 1\np: [*a0, *a0]\nr2: &g [*a6, *a6, *a6, *a6, *a6]\n` (361 B) | admits, total 3,910,684 (the true replay is about 10.3 M) | `repetition limit exceeded` in 2 ms, so it is safe as a red case |
| P33 | `a: &a ` + a 1 MiB plain scalar + `\nb: [*a, *a, …]` with 1,500 aliases (1.05 MB) | admits, total 1,500 (0.02 % of the cap) | `Ok`, **a 1.57 GB value, 1.54 GB peak**. At 4 MiB (a 2 MiB scalar and about 524,000 aliases) that is about 1.1 TB, an allocation abort |
| P34 | 16,384 lines of 127 `? ` then `?` (4 MiB) | 6,275,074 node events | matches plan.md L351-353 |
| P35 | every unit of 1 to 4 bytes over `?-:[]{},!&*`, space, line break, `a`, `'`, `"`, `\|`, tab and `#`, repeated to 8 KiB at the top level and inside `[ ]` and `{ }`, counting only parses that end without error | densest: `? `, `? ? ` (1.5 events per byte); nothing above | confirms "no denser shape found", over a wider alphabet than the planner's |

**The cap derivation.** The arithmetic holds (3/2 × 4,194,304 = 6,291,456; P34; P35). A denser alias-free shape, had
one been found, would not weaken the bound: the cap limits only the replay beyond what the document produces itself.
An admitted document costs at most its own events plus the cap. If the densest alias-free document held more events
than the cap, the cap would sit below it and "at most about twice the alias-free work" would still hold, only more
conservatively. The reasoning fails where it equates an event with a unit of work. A replayed event costs about what
an own event costs only when its scalar is short. The document's own scalars total at most 4 MiB, but replayed
scalars have no byte limit (U15).

**The previous highs and I22.** All are resolved by design and by the planned tests, except that I20's mirror is
incomplete (I23). I ran every T030-R2 document through the plan-faithful counter. Each budget case is refused with the
total tasks.md states: `laughs()` at 7,259,174; every `defs()` position at 8,367,128; the multi-line cases (a) to (f)
from 8,367,128 to 8,367,134; P8 at 7,093,859; the self-references, P8b, `&r` with and without `---` and `&k` alone
as `Open`. Every guard is admitted: `defs()` at 4,547,316, the unknown aliases stopping, the second document, reuse
guards at 727,513 and 3,910,682, and `&k a: *k` closed. The shared bundle has a total of 52 and 62 events of its own.

| ID (sev.) | Status | Evidence |
|-----------|--------|----------|
| U11 (HIGH) | **Resolved by design** | No owner column exists any more: libyaml's events delimit every node. Tested by (e) (anchor alone, after `!!map`, under `-`), `&r` without `---` and `&k` alone |
| U12 (HIGH) | **Resolved by design** | Tested by (d), the column-0 flow and quoted continuations (8,367,131 and 8,367,133) |
| U13 (HIGH) | **Resolved by design** | Tested by (c), `? &f` and `: &f` with indentless sequences |
| U14 (HIGH) | **Resolved by design** | Tested by (f), tab separation, both forms |
| I20 (HIGH) | **Resolved as written; superseded by I23** | P8 and P8b are mirrored and tested. Only the alias-before-overwrite order is missing |
| I21 (HIGH) | **Resolved** | The pass stops where the loader stops. The withdrawn rationale is corrected (plan.md L336-340, R6). Guards cover the unknown alias before and after the over-budget one. The fail-open risk ("an anchor the pass does not recognise") is gone, because the pass reads the same events |
| C6 (HIGH) | **Resolved** | 11 multi-line anchors plus 6 open-slot cases, all red-safe |
| I22 (LOW) | **Resolved** | Recomputed for events: n(n + 2), and n = 2,507 gives 6,290,063 ≤ cap < 6,295,080 (n = 2,508), in plan.md, R6 and T041-R2 |

### Red-commit safety and base-buildability (scratch builds, removed afterwards)

I added T030-R2's three functions, as specified, to a scratch copy of HEAD's `parse_bound.rs` (`git archive
7d0b7ead`; `contract.rs` there has the round 1 nesting pre-pass and no budget). The copy included every listed
budget case, guard, precedence pair and `%TAG` case, the bundle with its hand-expanded twin, and an under-1 kB
assertion on every document. Run under `ulimit -v 4000000`:

- *Red commit (HEAD's code):* exit 101, 0.03 s, all three `FAILED` on their first detail assertion, with no signal,
  abort or allocation failure. The first case of function 1 fails with `"not YAML (repetition limit exceeded)"`. Every
  budget document gives either the repetition-limit error or `"recursion limit exceeded"` (the six open-slot cases).
  17 `%TAG` directives parse (`None`). In function 3 both `TOO_DEEP` pairs hold, and `tags(17)` + `---` + `laughs()`
  gives the repetition-limit error. Every guard holds (each gives the repetition-limit error, so none is refused with
  `BUDGET` or `TOO_DEEP`). `digest_of(shared)` is `Ok` and equals `digest_of(expanded)`. P32 also gives the
  repetition-limit error, so it can be added as a red case.
- *Phase 3 scaffold* (`ba1759ae`, the four final test files overlaid): the same three functions fail on assertions
  (`"not JSON (…) and not YAML (repetition limit exceeded)"`, `None` for 17 `%TAG` lines), with no abort.
- *Phase base* (`6907b9e6`, the four final phase 3 test files overlaid): `cargo test -p studio-core --test
  parse_bound --frozen --no-run` gives exactly one error, `E0432` at the `use` of `spawn_supervisor_with_hooks` /
  `SupervisorHooks`. T042-R2's expectation holds. No planned test imports `libyaml_rs`. One that did would fail to
  build on the base, on the scaffold and on the red commit, because the dependency only arrives with T034-R2's green
  change. A scaffold build error would count as unusable, so the red tests must keep going through `digest_of` only,
  as T030-R2 now says.
- *Lockfile:* adding `libyaml-rs = "=0.3.0"` to `[workspace.dependencies]` and `{ workspace = true }` to studio-core,
  then `cargo metadata --offline`, changes `Cargo.lock` by exactly one line, `"libyaml-rs",` in studio-core's
  dependencies, as T034-R2 says.

### Supply chain and `unsafe`

- *Supply chain (holds).* `Cargo.lock` L278-281 already locks `libyaml-rs` 0.3.0 (crates.io, checksum `2e126dd…`).
  `yaml_serde` 0.10.7 requires `^0.3` (index). index.crates.io gives `pubtime` 2026-03-11T18:39:38Z, not yanked:
  294 days before 2026-12-30. `check.mjs` `cargoAgeCheck` (L399-436) checks every registry crate in `Cargo.lock`
  against `AGE_MS = 14 days`, whether or not it is direct. A crate already in the lock is therefore checked today, and
  becoming direct changes nothing. `.github/security-age-exceptions.json` has `"entries": []`. libyaml-rs 0.3.0
  declares no features, so feature unification cannot change the lock. The `cargo-pins` comment form matches the
  existing pins.
- *`unsafe` (allowed; no special lens).* Neither the constitution nor the plan template restricts `unsafe`. No crate
  sets `forbid(unsafe_code)`, no workspace `[lints]` exist, and `crates/studio-core` already has seven `unsafe` sites
  (libc in `supervisor/process.rs` and the fake service). The quality gate is `cargo clippy -- -D warnings`, which
  does not include `clippy::undocumented_unsafe_blocks` (a restriction lint). The triage class is `feature` (areas
  rust-host, ci-perf, docs-hygiene). Per `classes.json` that means squad lenses correctness and testability, no review
  lens, and the phase review by `reviewer-renata` with the `rust-host` stack lens, which `contract.rs` and the
  manifests match. No rule requires a security lens: that lens comes only with class governance-security or the
  security area, and neither covers `Cargo.toml`. A new dependency is not a supply-chain policy change. The plan's
  promises (heap-pinned parser, every event deleted on every path, a `// SAFETY:` comment on every block) are
  therefore checked only by the phase reviewer's reading. No gate or evidence task checks them (L16). libyaml-rs is
  libyaml transpiled to Rust by c2rust, not a C library, so "FFI" (plan.md L469) is loose: no foreign code or linking
  is involved.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I23 | Inconsistency | HIGH | plan.md:L318-324 (names and ids, "An alias resolves through both tables"), L330-331 (`Closed(size)` added at the alias); research.md:L174-178; tasks.md:L584-593 (T034-R2); data-model.md:L38-40 | `yaml_serde` resolves an alias to an id when it loads the alias, but resolves the id to a node only when it replays, through the final `document.aliases` map (`de.rs` L486). After a reused name, a later anchor takes the same id and overwrites that entry. Every alias already counted against the id then replays the later node. The plan adds the slot's size at alias time, so it counts the earlier node. P30: `p: [*a, *a]` replays `w`, defined after it. P31 (804 kB): the plan's counter admits at 3 % of the cap and `yaml_serde` aborts on an allocation failure. No T030-R2 case puts the alias before the overwriting anchor, and the reuse guards cannot catch it. | Refuse with the budget detail at an anchor that overwrites an existing slot (`id < slots.len()`, possible only after a name reuse) when any alias has already resolved to that id (a per-slot flag), or refuse every reused anchor name (PyYAML never reuses one). Aliases inside the overwriting node already hit `Open`. Add P32 (361 B, red-safe, repetition limit on the red commit) to T030-R2's budget list, and say in plan.md and R6 that the id-to-node binding is the final one. |
| U15 | Underspecification | HIGH | spec.md:L279-284 (FR-007 "measured in YAML parser events"); plan.md:L325-326 (a scalar's anchor has size 1), L349-358 ("within about twice the alias-free work"), L459-462; research.md:L180-184, L213-216; contracts/rust-api.md:L38-43; data-model.md:L37-41 | The budget counts events, but `yaml_serde`'s cost per replayed event grows with the scalar's length: each alias to a scalar, and each scalar inside an aliased node, becomes a new `String` holding a copy of its bytes (keys included). P33: 1.05 MB with 1,500 aliases to a 1 MiB scalar is admitted at 0.02 % of the cap and builds a 1.57 GB value (1.54 GB peak). The same shape at 4 MiB is about 1.1 TB, which is the production allocation abort R2-01 was raised for. The cap derivation's "at most as many events as the densest alias-free document" is true, but it does not bound memory: an alias-free 4 MiB document holds at most 4 MiB of scalar bytes, while replayed bytes have no limit. | Operator decision, because FR-007 says "measured in YAML parser events". Also count replayed scalar bytes. Example: an anchor's size gets a second component, the sum of its scalars' `data.scalar.length`, with aliases adding both components and a byte cap of `DOCUMENT_CAP` or a stated multiple of it. Or weight each scalar as 1 + length / k. Give the detail and cap the same derivation discipline. Red-safe test: `defs()` with `l0: &a0` + a 10-byte scalar replays `a0` about 1.87 M times (18.7 MB) within the event cap and stops at the repetition limit on the red commit. Update FR-007, R6, contracts/rust-api.md, data-model.md and T041-R2 (measure the long-scalar shape too). |
| L16 | Underspecification | LOW | plan.md:L374-379 (Unsafe code), L469-471 (Risks, "Unsafe FFI wrapper"); tasks.md:L583-588 (T034-R2), L639-656 (T042-R2) | `unsafe` is allowed, and no lens beyond the phase review's `rust-host` lens is required. But the wrapper's safety promises (heap-pinned parser, events deleted on every return path, `// SAFETY:` on every block) are enforced by no gate (`undocumented_unsafe_blocks` is off under `-D warnings`) and checked by no evidence item. "FFI" is inaccurate: libyaml-rs is c2rust-transpiled Rust. | Put `#[deny(clippy::undocumented_unsafe_blocks)]` on the wrapper module so the clippy gate checks the comments, and name the wrapper (event deletion on early returns, `Drop`) as a phase review focus in T042-R2's fix note. Say "unsafe wrapper over libyaml-rs's C-style API" instead of "FFI". Optional: a Miri run of one small `digest_of` case, feasible because no C code is involved. |
| I24 | Inconsistency | LOW | tasks.md:L542 (T030-R2, shared bundle) | "52 events in total": the counter's expansion total for `shared` is 52, while the document itself has 62 node events. The wording reads as the latter. | Say "its aliases expand to 52 events". |
| I19 | Inconsistency | LOW | research.md:L436 (R11 leftover-parse row) vs R6; crates/studio-core/README.md Known limits | Carried forward unchanged: R11 and the crate README still say "Not bounded by the pre-pass". These are pending edits of T040-R2 and T041-R2, which name them. | None beyond T040-R2 and T041-R2. |
| U9 | Underspecification | LOW | tasks.md T029; research.md R5 Test; quickstart.md:L51 | Carried forward unchanged: T029 asserts only the total after `stop()` (3), which merges US5 scenarios 4 and 7. | Optional: also assert `count == 2` after the drained `Stopped`. |
| A2 | Ambiguity | LOW | research.md:L133-135 (R6) | Carried forward unchanged: "over-counts" and "a lower bound on true YAML depth" read as contradictory. | Reword L135 to "not an upper bound". |
| I6 | Inconsistency | LOW | research.md R6 Tests case 3; quickstart.md:L52; tasks.md T030 case 3 | Carried forward unchanged: only T030 carries the qualifier "starts at column 0 and has no other block indicator" for the admitted 128-level line. | Add the qualifier to R6 case 3 and to the quickstart row. |

### Other previous findings

| ID | Status |
|----|--------|
| I16, C3, I17, U10, C4, I18, C5 | Resolved earlier; `7d0b7ead` keeps their evidence (C3's positions, U10's precedence pairs, C4's column-0 guard and C5's T041-R2 measurement are all still in T030-R2 and T041-R2) |
| U8, I14, I15, I7, I8-I13, U5-U7, A1, I5, C1, C2, I1-I4, U1-U4 | Resolved or decided earlier; unchanged |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 route-classification | Yes | T002, T003, T005, T006, T010, T011 | phase 1 approved |
| FR-002 digest-is-unavailable | Yes | T014, T015, T019 | |
| FR-003 pin-unreadable-kind-and-docs | Yes | T014, T015, T019, T023, T024, T025 | |
| FR-004 stream-generation | Yes | T014, T016, T021, T023, T024, T025 | |
| FR-005 terminal-state-after-panic | Yes | T002, T004, T007, T008, T010, T011, T012 | phase 1 approved |
| FR-006 retry-drain | Yes | T029, T036, T041 | U9 optional |
| FR-007 parse-bound (nesting, alias budget, `%TAG`) | Yes | T030, T034, T035, T040, T041; T030-R2, T034-R2, T040-R2, T041-R2, T042-R2 | I23 (replay-time binding), U15 (scalar bytes) |
| FR-008 owner-scan-off-worker | Yes | T027, T028, T031, T037, T041 | D2 |
| FR-009 transient-spawn-retry | Yes | T028, T032, T038, T039 | D2 |
| FR-010 supervisor-pin-mapping | Yes | T015, T020 | |
| FR-011 loopback-refuses-port-0 | Yes | T014, T017, T018, T022 | D1 |
| FR-012 scratch-and-claim-dirs | Yes | T043, T044, T047, T048, T051 | D3 |
| FR-013 fake-out-of-release | Yes | T009, T045, T046, T048, T051, T053 | |
| FR-014 no-dependency-on-tests | Yes | T043, T047, T053 | D3 |
| FR-015 no-unread-logs | Yes | T045, T049 | |
| FR-016 readiness-race-integration | Yes | T050, T052 | |
| FR-017 red-first-evidence | Yes | T013, T026, T042, T030-R2, T042-R2, T053 | fix-round red fails on assertions (prototype) and builds on the base with `E0432` only |
| FR-018 phase-1-holds-FR-001-FR-005 | Yes | T001-T013 | |
| SC-001 items-traceable | Yes | item table, T053 | |
| SC-002 panic-terminal-1s | Yes | T004, T012 | |
| SC-003 parse-4MiB-budget | Yes | T030, T041, T041-R2, T042-R2 | the bound holds only once I23 and U15 are fixed |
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
| `Actual.Unparseable.detail` (pre-pass details) | data-model.md § Actual | T030, T034, T030-R2, T034-R2 | consistent: `"nesting deeper than 128"`, `"more than 16 %TAG directives"` and `"alias expansion over 6291456 events"` match in data-model, plan, R6, contracts, quickstart and tasks |
| `ChangeStream.endpoint` / `ChangeStream.generation` | data-model.md § ChangeStream | T014, T021 | consistent |
| `ServiceEndpoint.loopback` | data-model.md § ServiceEndpoint::loopback | T014, T017, T022 | consistent |
| `SupervisorHooks.ownership_probe` | data-model.md § SupervisorHooks and spawn_supervisor_with_hooks | T028, T031, T037 | consistent |
| `SupervisorHooks.spawn_fault` | same | T028, T032, T038 | consistent |
| `SupervisorConfig.hooks` | removed by D2 | — | no task or artifact still names it |

**Constitution Alignment Issues:** none.

- VIII: the fix round's red commit is test-only, in `tests/`, fails on detail assertions without exhausting memory on
  the red commit and on the scaffold, and adds no base build error (prototype).
- III: no file under `contracts/` changes.
- IX: R2-01 (b) refined carries the operator and the relaying session, and I23 and U15 ask for the definition to be
  completed, not for the decision to change.
- VII: this report names no absolute or temporary path, and the scratch copies lived outside the repository and were
  removed.
- `unsafe`: the constitution has no rule on it (see above).

**Unmapped Tasks:** none.

**Metrics:**

- Total Requirements: 26 (FR-001 to FR-018, SC-001 to SC-008)
- Total Tasks: 57 active (T001 to T053 with T033 removed, plus T030-R2, T034-R2, T040-R2, T041-R2, T042-R2)
- Coverage %: 100
- Ambiguity Count: 1
- Duplication Count: 0
- Critical Issues Count: 0

### Next Actions

- No CRITICAL finding. Two HIGH findings, both in what the alias pass counts. Resolve them before the phase 3 fix
  round starts (T030-R2), because T034-R2 implements "exactly as plan.md defines it":
  - I23: bind aliases as `yaml_serde` replays them. Refuse when an anchor overwrites a slot that an alias already
    resolved to, or refuse reused names. Add P32 to T030-R2. This is a manual edit of plan.md § R2-01, R6 and
    T030-R2/T034-R2.
  - U15: count replayed scalar bytes as well as events. This is an operator decision, because FR-007 says "measured
    in YAML parser events". Then edit spec.md FR-007, plan.md, R6, data-model.md, contracts/rust-api.md, T030-R2 (the
    red-safe `defs()` variant with a 10-byte `a0`), T034-R2 and T041-R2 (measure the long-scalar shape).
- LOW: L16 (lint the `// SAFETY:` comments, name the wrapper in the review focus, drop "FFI") and I24 can go into the
  same edit. I19 stays with T040-R2 and T041-R2. U9, A2 and I6 can wait.
- Holding without change: the cap arithmetic and the "no denser shape" claim (P34, P35), the supply-chain claim, the
  lockfile delta, red-commit and scaffold safety of every planned document, and phase 3 base-buildability (`E0432`
  only).
