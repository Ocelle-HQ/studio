---
analyzed_at: 2026-12-30T01:24:22Z
input_digest: sha256:53189c426042b18419bfceca6d1ec8c91981b321282437498cf0168a49850fdd
critical: 0
high: 1
medium: 0
low: 7
coverage: 100
---

## Specification Analysis Report

Feature: `specs/006-studio-core-follow-ups`. This re-analysis is at `35078dee`, which applies the operator's U15
option (a), I23, L16 and I24 to spec.md FR-007, plan.md § Operator decisions R2-01 and R2-02, research.md R6,
data-model.md § Actual, contracts/rust-api.md § Host guidance, quickstart.md and tasks.md T030-R2 to T042-R2.

Inputs: those artifacts and the constitution. Also read: `contract.rs` and `tests/parse_bound.rs` at HEAD, the
`yaml_serde` 0.10.7 sources (`src/loader.rs`, `src/de.rs`, `src/libyaml/parser.rs`, `src/libyaml/tag.rs`) and
libyaml-rs 0.3.0 (`src/parser.rs`, `src/api.rs`). `.specify/extensions.yml` registers no `before_analyze` or
`after_analyze` hook.

**Summary.** I23, U15, L16 and I24 are resolved by design and by the planned tests. A prototype of the counter,
written as plan.md defines it, gives every total that tasks.md states. The four T030-R2 functions fail on detail
assertions on the red commit and on the scaffold, with no abort. The phase base gives `E0432` only.

One new HIGH finding, U16, is outside the alias budget. libyaml expands a `%TAG` handle into a fresh copy of its
prefix on every node that uses it, and `yaml_serde`'s loader keeps every copy. A 334 kB document reached a 2.05 GB
peak. At 4 MiB, `yaml_serde` aborted on an allocation failure, and the planned alias pass itself ran for more than
60 s.

### `yaml_serde` 0.10.7 replay against the weighted counter

| What replay touches | `yaml_serde` (source) | plan.md | Verdict |
|---------------------|-----------------------|---------|---------|
| Scalar values and keys | The loader copies `data.scalar.length` bytes once into `Scalar.value` (`libyaml/parser.rs` L120-122). Each replay hands `serde_json` a `&str` (`de.rs` `visit_scalar`, L860-902), and `serde_json` allocates a new `String` for a value or a map key | counted at `data.scalar.length`, keys included, whatever type the scalar resolves to (L356-361) | bounded; numbers, booleans and nulls are over-counted, which is safe |
| Tags | The loader stores one `Tag(Box<[u8]>)` per event (`parser.rs` L119, L158-162; linear in events). Replay only **borrows** it: compared in `visit_scalar` (`Tag == str` is a slice comparison, `tag.rs` L22-26), or passed as `&'document str` to `visit_enum` (`de.rs` L1211-1252, `EnumAccess.tag`). It is never cloned | 0 bytes (L361-363) | **matches: replay never copies a tag**. The rationale has a wrong detail (A3), and there is a load-time amplification through `%TAG` (U16) |
| Anchor and alias names | The loader `.take()`s the anchor into the `anchors` map (`loader.rs` L91-111). `Event::Alias` holds only the id (L83-84) | 0 bytes | matches; nothing is copied per replay |
| Other per-replay work | `serde_json` `Vec` and `Map` nodes, one per replayed event (`preserve_order`: an `IndexMap` hashes each key once, O(length)). Number parsing is O(length) without allocation. Error paths copy only on refusal | events + bytes | bounded by events and bytes up to a constant factor (the JSON escaping in `canonical_json` is at most 6× the bytes) |
| Binding | name to id at alias time (`loader.rs` L83); id to node at replay, through the final `document.aliases` (`de.rs` L486) | `used` flag per slot; an anchor that overwrites a used slot is refused (L341-355) | **matches** (I23 resolved, analysis below) |
| Repetition limit | `jumpcount > events.len() * 100` (`de.rs` L481-484) | not relied on | consistent |

**I23 used-flag logic.** At an alias, the slot holds either the size of the last anchor event written to that id
(an exact count) or the size of an enclosing collection whose anchor wrote the id before an inner anchor took it.
That size is at least the inner node's, so it over-counts, which is safe. After an alias marks the slot used, no
anchor can rebind the id without the `REUSED` refusal. A collection's end event writes a size but changes no binding
in `yaml_serde`, so the final binding is always one the pass has counted. Probes:

- `x: &a 1\ny: &a [&g 5, *g, 7]\nz: *g\n`: admitted. The pass counts the inner `*g` exactly and `z` at `y`'s size,
  an over-count. `yaml_serde` returns `Ok`.
- `x: &a 1\ny: &a [*a, &g 5]\n`: refused with the events detail, because the slot is `Open`. `yaml_serde` returns
  `Ok`, with `y` = `[5, 5]`. The refusal is safe but conservative and misattributed (I25, LOW).

Neither shape occurs without a reused name, and PyYAML never reuses one.

**Cap derivations and tie rule.** 4,194,304 / 2 × 3 = 6,291,456, and the byte cap is `DOCUMENT_CAP`. The prototype
confirms every threshold that plan.md and T041-R2 state:

| Shape | Admitted | Refused |
|-------|----------|---------|
| one-letter items | n = 2,048: 4,198,400 events, 4,194,304 bytes | n = 2,049, bytes detail |
| empty items | n = 2,507: 6,290,063 events | n = 2,508, events detail |
| 4,096-byte scalar | 1,024 aliases | 1,025 aliases, bytes detail |

P33 at size (a 2 MiB scalar) is refused at the third alias. The tie rule ("events checked first", so an alias that
takes both totals over gives the events detail) reads the same in plan.md L384-389 and L396-401, R6 L186-188 and
T034-R2. The byte cap's "1.5×" bound on a document's own scalars (`\L` and `\P`, 2 bytes to 3) holds.

### Probes (scratch builds outside the repository, removed afterwards; locked crates; release unless noted; `ulimit -v` 4 GB; peak = `VmHWM`)

The counter is a prototype written as plan.md L332-401 and T034-R2 define it, `used` flags included.

| Probe | Document | Counter (plan.md) | `yaml_serde` 0.10.7 |
|-------|----------|-------------------|---------------------|
| every T030-R2 document | built as tasks.md L485-612 lists them | every total as stated: `laughs()` 4,925,842 events and 6,333,330 bytes (`BYTES`); `defs()` cases 8,367,128 events and 3,445,320 bytes; C6 (a) to (f) from 8,367,128 to 8,367,134; P8 7,093,859; `long_head` refusals at 4,493,824 bytes (170,466, 310,898 and 381,114 events), and 4,564,040 bytes for `{X: 1}`; P30 `REUSED` with 2 counted; P32 `REUSED` at 727,514; guards admitted (4,547,316; 727,513; 3,910,682; 90,888 events with 2,396,672 bytes; 2,658,816; 2,700,360 bytes); bundles 52 events and 151 bytes (62 own events), and 24 events and 456 bytes | — |
| P36 | `%TAG !e! tag:` + 64 KiB of `a`, `---`, then 8,000 × `- !e!x 1` (138 kB) | admits, total (0, 0); libyaml copies 524 MB of tags in 39 ms | `Ok`, **516 MB peak** |
| P36b | the same with a 256 KiB prefix (334 kB) | admits; 2.1 GB of tags copied | `Ok`, **2.05 GB peak** in 0.85 s |
| P36c | the same with a 2 MiB prefix and 233,000 nodes (4 MiB; about 489 GB of tags) | **still running after 60 s** (killed) | **`memory allocation of 2097157 bytes failed`**, aborted after 2.3 s |
| tags | `a: !<tag:x> hello` / `a: !foo hello` / `%TAG !e! tag:example.com,2026:` + `a: !e!x [1, 2]` | — | `Ok` / `invalid type: enum` / `Ok` |

### Red-commit safety and base-buildability (scratch copies via `git archive`)

T030-R2's four functions and helpers were written as specified, in a scratch `parse_bound.rs`. Every document stayed
under 1 kB (the largest is 954 bytes), and the bundle twins compare `digest_of`. Debug build, `ulimit -v` 4 GB:

- **Red commit (HEAD `35078dee` code):** exit 101 in 0.02 s. All four functions fail on their first detail
  assertion, with no signal, abort or allocation failure:
  - function 1: `laughs`, `"not YAML (repetition limit exceeded)"` ≠ `BYTES`;
  - function 2: `tags17`, `None` ≠ `TAGS`;
  - function 3: `tags+laughs`, the repetition limit ≠ `TAGS`;
  - function 4: `long X`, the repetition limit ≠ `BYTES`.

  A diagnostic pass over every document behaved as tasks.md says:
  - each budget document gives the repetition limit or `recursion limit exceeded`, within 21 ms;
  - **P30 parses (`Ok`)**, and P32 gives the repetition limit;
  - every guard holds, including the `long_head` guards (repetition limit), and every digest twin is equal.
- **Scaffold (`ba1759ae`, the four final phase 3 test files overlaid):** the same four failures on assertions (`"not
  JSON (…) and not YAML (repetition limit exceeded)"`, `None`), with no abort. P30 is `Ok`.
- **Phase base (`6907b9e6`, the same overlay):** `cargo test -p studio-core --test parse_bound --frozen --no-run`
  gives exactly one error, `E0432` at the `use` of `spawn_supervisor_with_hooks` / `SupervisorHooks`. T042-R2's
  expectation holds. No planned test imports `libyaml_rs`.

### L16 evidence approach (T042-R2)

I checked it on a scratch crate (edition 2021, as this workspace uses; clippy 0.1.98):

- An inline `mod w { #![deny(clippy::undocumented_unsafe_blocks)] … }` with a commented block passes
  `cargo clippy -- -D warnings`.
- With the `// SAFETY:` comment deleted, the run fails with `unsafe block missing a safety comment` at that block.
  The positive half and the negative half are therefore sound.
- `cargo build` (rustc only) ignores the `clippy::` attribute without a warning. The attribute is in `contract.rs`
  (the green change), not in `tests/`, and the negative run happens outside the repository. So the approach cannot
  affect the red commit, the scaffold check or `compileRed`: it is red-safe.

One gap (L17): in the same module, an `unsafe fn` whose body dereferences a raw pointer **without** an `unsafe`
block passes the deny. In edition 2021 `unsafe_op_in_unsafe_fn` is allow-by-default. Adding
`#![deny(unsafe_op_in_unsafe_fn)]` made the same body fail with `E0133`.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| U16 | Underspecification | HIGH | spec.md:L279-293 (FR-007, "Parsing … MUST be bounded"), L348 (SC-003); plan.md:L468-483 (R2-02 bounds only the directive count), L533-546 (the claim "the slowest admitted document is either a nesting shape or one of the largest expansions"), L547-551 ("Alias pass cost … linear, about 0.26 s for 4 MiB"); research.md:L164-171 (R6 `%TAG`); tasks.md:L663-671 (T040-R2 states the bound), L673-705 (T041-R2 measures no tag shape) | libyaml builds each node's tag as `malloc(prefix_len + suffix_len + 1)` and copies the `%TAG` prefix into it (libyaml-rs `parser.rs` L500-524). Every node written `!e!x` therefore carries its own copy of the prefix, and `yaml_serde`'s loader keeps one `Tag` box per event for the whole document (`libyaml/parser.rs` L119, L158-162). The prefix is written once, so the amplification is prefix length × tagged nodes, with no aliases at all. P36b: 334 kB, `Ok`, 2.05 GB peak. P36c (4 MiB): `yaml_serde` aborts on an allocation failure. The planned alias pass sees the same per-event copies (it deletes each one, so its memory stays flat), but it ran for over 60 s on P36c, against a 10 s budget, in a `spawn_blocking` thread the deadline cannot stop. `yaml_serde` would then abort the host. The 16-directive cap does not help, because one directive suffices. | Operator decision, because FR-007 lists the refusal set. The check must come before libyaml, because libyaml-rs itself performs the copy. Options: (a) the textual pre-pass refuses a `%TAG` whose prefix is longer than a stated bound (for example 64 bytes, which caps the copies at about 4 MiB / 6 bytes per node × 65 ≈ 45 MB) with its own detail; (b) refuse every `%TAG` (R2-02 option (a), not chosen before); (c) a textual count of prefix length × handle uses (more to misread). Then: a red-safe T030-R2 case (for example a 512-byte prefix and 100 nodes: about 51 kB of tags, no blowup on the red commit), a T041-R2 measurement of the largest admitted prefix shape, and updates to FR-007, R6, data-model.md, contracts/rust-api.md and the plan's bound and pass-cost claims. |
| L17 | Underspecification | LOW | plan.md:L443-455 (Unsafe code, Lint: libyaml-rs exposes `unsafe fn`, wrapper modelled on `yaml_serde`'s `unsafe fn convert_event` and `optional_anchor`); tasks.md:L633-638 (T034-R2), L712-717 (T042-R2) | `#![deny(clippy::undocumented_unsafe_blocks)]` checks `unsafe` blocks only. In edition 2021, an `unsafe fn` in the wrapper may call libyaml-rs or dereference raw pointers with no block and no `// SAFETY:` comment, and the gate stays green (scratch crate above). | Add `#![deny(unsafe_op_in_unsafe_fn)]` beside the clippy deny in the wrapper submodule, which forces blocks inside `unsafe fn` (and so comments), and include that line in T042-R2's grep. Or say that the wrapper declares no `unsafe fn`. |
| A3 | Ambiguity | LOW | plan.md:L361-363 | "A node with a non-core tag goes through `visit_enum`, which `serde_json::Value` refuses" is true only for a resolved tag that starts with `!` (`parse_tag`, `de.rs` L1192-1203). A verbatim `!<tag:x>` or a `%TAG`-expanded `tag:…` tag is accepted as untyped (probe: both `Ok`). The conclusion holds: replay copies no tag. | Reword to "a tag is never copied into the value: replay only compares it or passes it by reference (`de.rs` `visit_scalar`, `EnumAccess`)". |
| I25 | Inconsistency | LOW | plan.md:L380-383 (slot `Open`: "`yaml_serde` would recurse until its depth limit"), L349-352 | After a reused name, an alias inside a collection that holds the reused id can meet `Open` while `yaml_serde` replays a finite later node: `x: &a 1\ny: &a [*a, &g 5]\n` parses `Ok` (`y` = `[5, 5]`) but is refused with `"alias expansion over 6291456 events"`. The refusal is safe, since its later anchor `g` would be refused as `REUSED` anyway, but the stated reason is wrong for it. | Say that an `Open` slot is a self-reference or, after a reused name, a rebinding, both refused with the events detail. Or refuse it with `REUSED` when the slot's id is below `slots.len()` because of a reuse. |
| I19 | Inconsistency | LOW | research.md:L466 (R11 leftover-parse row) vs R6; crates/studio-core/README.md Known limits | Carried forward unchanged: R11 and the crate README still say "Not bounded by the pre-pass". These are pending edits of T040-R2 and T041-R2, which name them. | None beyond T040-R2 and T041-R2 (and U16, so they do not claim a bound that `%TAG` breaks). |
| U9 | Underspecification | LOW | tasks.md:L353-362 (T029); research.md R5 Test; quickstart.md:L51 | Carried forward unchanged: T029 asserts only the total after `stop()` (3), which merges US5 scenarios 4 and 7. | Optional: also assert `count == 2` after the drained `Stopped`. |
| A2 | Ambiguity | LOW | research.md:L133-135 (R6) | Carried forward unchanged: "over-counts" and "a lower bound on true YAML depth" read as contradictory. | Reword L135 to "not an upper bound". |
| I6 | Inconsistency | LOW | research.md:L251-254 (R6 Tests case 3); quickstart.md:L52; tasks.md:L380 (T030 case 3) | Carried forward unchanged: only T030 carries the qualifier "starts at column 0 and has no other block indicator" for the admitted 128-level line. | Add the qualifier to R6 case 3 and to the quickstart row. |

### Previous findings

| ID (sev.) | Status | Evidence |
|-----------|--------|----------|
| I23 (HIGH) | **Resolved by design and by tests** | plan.md L336-355, R6 L188-196, T034-R2: `used` flag, refusal at an anchor that overwrites a used slot, detail `"alias expansion through a reused anchor name"`. It mirrors `de.rs` L486, as shown above. T030-R2 function 4 refuses P30 (`Ok` on the red commit) and P32 with `REUSED`, and keeps the alias-before-reuse and no-later-anchor guards with digests |
| U15 (HIGH) | **Resolved by design and by tests** (operator option (a)) | FR-007 now reads "events and scalar bytes". Two components per size and total; `data.scalar.length` is exactly what `yaml_serde` copies; keys are counted; tags and names count 0, and replay copies neither. Byte cap `DOCUMENT_CAP` with the tie rule. Tested by `laughs()` (bytes first) and the three `long_head` refusals (a scalar anchor, a string inside a sequence, a mapping key, each through five levels), with guards one level lower and a text-bearing bundle. T041-R2 measures the event, byte and long-string limits and the refused P33 at size. The one remaining byte source is U16, which is load-time, not replay |
| L16 (LOW) | **Resolved**, with a gap (L17) | Private inline submodule under `#![deny(clippy::undocumented_unsafe_blocks)]`; "FFI" dropped (only the "not FFI" note in T034-R2 remains); T042-R2 has a grep and a scratch negative run, which is sound and red-safe; the fix note names the wrapper as a review focus |
| I24 (LOW) | **Resolved** | tasks.md L560-561: "62 node events of its own, and its aliases expand to 52 events and 151 bytes" (prototype: 62 own, 52 and 151) |
| U11-U14, I20-I22, C6 | Resolved earlier; `35078dee` keeps their cases (all totals re-verified above) | |
| I16, C3, I17, U10, C4, I18, C5, U8, I14, I15, I7, I8-I13, U5-U7, A1, I5, C1, C2, I1-I4, U1-U4 | Resolved or decided earlier; unchanged | |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 route-classification | Yes | T002, T003, T005, T006, T010, T011 | phase 1 approved |
| FR-002 digest-is-unavailable | Yes | T014, T015, T019 | |
| FR-003 pin-unreadable-kind-and-docs | Yes | T014, T015, T019, T023, T024, T025 | |
| FR-004 stream-generation | Yes | T014, T016, T021, T023, T024, T025 | |
| FR-005 terminal-state-after-panic | Yes | T002, T004, T007, T008, T010, T011, T012 | phase 1 approved |
| FR-006 retry-drain | Yes | T029, T036, T041 | U9 optional |
| FR-007 parse-bound (nesting, alias budget, `%TAG`) | Yes | T030, T034, T035, T040, T041; T030-R2, T034-R2, T040-R2, T041-R2, T042-R2 | U16 (`%TAG` prefix expansion) |
| FR-008 owner-scan-off-worker | Yes | T027, T028, T031, T037, T041 | D2 |
| FR-009 transient-spawn-retry | Yes | T028, T032, T038, T039 | D2 |
| FR-010 supervisor-pin-mapping | Yes | T015, T020 | |
| FR-011 loopback-refuses-port-0 | Yes | T014, T017, T018, T022 | D1 |
| FR-012 scratch-and-claim-dirs | Yes | T043, T044, T047, T048, T051 | D3 |
| FR-013 fake-out-of-release | Yes | T009, T045, T046, T048, T051, T053 | |
| FR-014 no-dependency-on-tests | Yes | T043, T047, T053 | D3 |
| FR-015 no-unread-logs | Yes | T045, T049 | |
| FR-016 readiness-race-integration | Yes | T050, T052 | |
| FR-017 red-first-evidence | Yes | T013, T026, T042, T030-R2, T042-R2, T053 | fix-round red fails on assertions on the red commit and the scaffold, and gives `E0432` only on the base (verified) |
| FR-018 phase-1-holds-FR-001-FR-005 | Yes | T001-T013 | |
| SC-001 items-traceable | Yes | item table, T053 | |
| SC-002 panic-terminal-1s | Yes | T004, T012 | |
| SC-003 parse-4MiB-budget | Yes | T030, T041, T041-R2, T042-R2 | the start check ends in time, but U16 leaves a host abort after it |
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
| `Actual.Unparseable.detail` (pre-pass details) | data-model.md § Actual | T030, T034, T030-R2, T034-R2 | consistent: the five details (`"nesting deeper than 128"`, `"more than 16 %TAG directives"`, `"alias expansion over 6291456 events"`, `"alias expansion over 4194304 bytes"`, `"alias expansion through a reused anchor name"`) match in spec, data-model, plan, R6, contracts, quickstart and tasks |
| `ChangeStream.endpoint` / `ChangeStream.generation` | data-model.md § ChangeStream | T014, T021 | consistent |
| `ServiceEndpoint.loopback` | data-model.md § ServiceEndpoint::loopback | T014, T017, T022 | consistent |
| `SupervisorHooks.ownership_probe` | data-model.md § SupervisorHooks and spawn_supervisor_with_hooks | T028, T031, T037 | consistent |
| `SupervisorHooks.spawn_fault` | same | T028, T032, T038 | consistent |
| `SupervisorConfig.hooks` | removed by D2 | — | no task or artifact still names it |

**Constitution Alignment Issues:** none.

- VIII: the fix round's red commit is test-only, in `tests/`. Verified: it fails on detail assertions, without
  exhausting memory, on the red commit and on the scaffold, and adds no base build error.
- III: no file under `contracts/` changes.
- IX: U15 (a), I23 and L16 carry the operator and the relaying session. U16 asks the operator for a new refusal,
  not for a change to an earlier decision.
- VII: this report names no absolute or temporary path. The scratch copies lived outside the repository and were
  removed. T042-R2's negative clippy run must redact its scratch paths, as T042-R2 already requires for every log.

**Unmapped Tasks:** none.

**Metrics:**

- Total Requirements: 26 (FR-001 to FR-018, SC-001 to SC-008)
- Total Tasks: 57 active (T001 to T053 with T033 removed, plus T030-R2, T034-R2, T040-R2, T041-R2, T042-R2)
- Coverage %: 100
- Ambiguity Count: 2 (A2, A3)
- Duplication Count: 0
- Critical Issues Count: 0

### Next Actions

- No CRITICAL finding. Resolve the one HIGH before the fix round starts (T030-R2), because T034-R2 implements
  "exactly as plan.md defines it" and T040-R2 would publish a bound that U16 breaks:
  - U16: an operator decision on `%TAG` prefix expansion (a prefix-length cap in the textual pre-pass, refusing
    `%TAG`, or a textual count). Then edit spec.md FR-007, plan.md § R2-02 and § Risks, R6, data-model.md,
    contracts/rust-api.md, T030-R2 (a red-safe case), T034-R2 and T041-R2 (measure the largest admitted prefix
    shape).
- LOW: L17 (`#![deny(unsafe_op_in_unsafe_fn)]` in the wrapper), A3 and I25 (wording) can go into the same edit. I19
  stays with T040-R2 and T041-R2. U9, A2 and I6 can wait.
- Holding without change: I23, U15, L16 and I24 resolved; every T030-R2 total; the cap arithmetic and the tie rule;
  red-commit and scaffold safety of every planned document; phase 3 base-buildability (`E0432` only); the soundness
  of T042-R2's lint evidence.
