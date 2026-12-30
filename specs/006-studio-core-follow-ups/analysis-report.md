---
analyzed_at: 2026-12-30T01:50:34Z
input_digest: sha256:42437ca8b7cebd7c5fcb0b78f19539205eac1cf308d57543cfb61bb91892a5b1
critical: 0
high: 1
medium: 1
low: 6
coverage: 100
---

## Specification Analysis Report

Feature: `specs/006-studio-core-follow-ups`. This re-analysis is at `141b5345`. That commit applies the operator's
U16 decision (the textual pre-pass refuses every `%TAG` directive, detail `"%TAG directive"`, which replaces the limit
of 16). It also folds in L17, A3 and I25, across spec.md FR-007 and US5-1, plan.md, research.md R6, data-model.md,
contracts/rust-api.md, quickstart.md and tasks.md T030-R2 to T042-R2.

Inputs: those artifacts and the constitution. Also read: `contract.rs` (`parse_document`, `NestingScan`) and
`tests/parse_bound.rs` at HEAD, `examples/leftover_parse.rs`, the `yaml_serde` 0.10.7 sources (`src/libyaml/parser.rs`,
`src/de.rs`) and libyaml-rs 0.3.0 (`src/scanner.rs`, `src/reader.rs`, `src/macros.rs`, `src/parser.rs`).
`.specify/extensions.yml` registers no `before_analyze` or `after_analyze` hook.

**Summary.** U16, L17, A3 and I25 are resolved by design and by the planned tests. T030-R2's four functions, written
as specified, fail on detail assertions on the red commit and on the scaffold, with no abort. The phase base gives
`E0432` only.

One new HIGH finding, U17, is a gap in U16's fix. FR-007 refuses "a `%TAG` directive", but the plan defines a
directive as "a line that starts with `%TAG` at column 0", and the pre-pass it extends splits lines on `\n` only.
libyaml also starts a new line (column 0) after `\r`, NEL, LS and PS. A `%TAG` placed after one of those breaks is
never seen as a line start, and it still reaches libyaml. Measured: the P36b shape with any of the four breaks gives
`Ok` with a 2.05 GB peak, and the 4 MiB shape with `\r` makes `yaml_serde` abort on an allocation failure.

Every other shape on the admitted path stays linear. Tags through the default handles, verbatim tags, anchor names,
flow keys, escapes, `%YAML` and multi-document streams all measured within a constant factor of a plain 4 MiB
document (table below). One planned measurement, T041-R2's default-handle tag shape, is written so that it never
reaches libyaml (C7).

### The U16 decision as recorded

- **Design.** The textual pre-pass refuses at the first `%TAG` directive anywhere in the stream, with a fixed
  detail. The definition of a directive line (column 0, outside quoted scalars and block-scalar content) is unchanged
  from round 2. A column-0 `%TAG` after a top-level block-scalar header counts. Precedence with nesting is "first in
  document order". `MAX_TAG_DIRECTIVES` and `"more than 16 %TAG directives"` are gone from every artifact (searched).
  The detail is spelled the same in spec, plan (3), research (2), data-model, contracts, quickstart and tasks (6).
- **Rationale.** The plan says "each node's tag copy is at most 18 bytes longer than the tag text". It holds: `!!`
  (2 bytes) is replaced by `tag:yaml.org,2002:` (18 bytes), `!` by `!`, and a verbatim `!<…>` copies less than its
  text. `%xx` escapes in a tag only shrink it. The probes below confirm it.
- **Second document.** It must be checked: `yaml_serde` loads the whole second document, tags included, before it
  refuses "more than one document". In the `\r` variant, `a: 1\n...\r%TAG …` reached 2.05 GB and still ended with
  that error.
- **Label (A4).** The operator's "(a)" is the gate's option (a), "refuse every `%TAG`". In the 97b9f6a7 analysis
  report, U16's options were (a) a prefix-length cap, (b) refuse every `%TAG` and (c) a textual count. As it stands,
  "U16 (a)" in plan.md L490 and in 16 other places reads as the prefix cap to anyone checking it against that report.
  plan.md L520-521 ("Not chosen: a cap on prefix length and a textual count … (U16's other options)") does not settle
  it. A suggested wording is in A4.

### Probes (scratch builds outside the repository, removed afterwards; locked crates; release; `ulimit -v` 4 GB; peak = `VmHWM`)

| Probe | Document | `yaml_serde` 0.10.7 (`from_slice`, as `parse_document` calls it) | Line model of the planned pre-pass (`contract.rs` L312, `split(b'\n')`) |
|-------|----------|-------------------------------------------------------------------|---------------------------------------------------------------|
| P36b (`\n`) | `# c` + break + `%TAG !e! tag:` + 256 KiB `a` + break + `---` + break + 8,000 × `- !e!x 1` + break, with `\n` | `Ok`, 2.05 GB, 0.85 s | 1 line starts with `%TAG`: refused |
| P37 `\r` | the same with `\r` breaks (334 kB) | `Ok`, **2.05 GB**, 0.63 s | **0**: admitted |
| P37 NEL | the same with U+0085 (342 kB) | `Ok`, **2.05 GB** | **0** |
| P37 LS | the same with U+2028 (350 kB) | `Ok`, **2.05 GB** | **0** |
| P37 PS | the same with U+2029 (350 kB) | `Ok`, **2.05 GB** | **0** |
| P37 leading `\r` | `\r%TAG …\r---\r…`, with no comment | `Ok`, 2.05 GB | 0 |
| P37 second document | `a: 1\n...\r%TAG …\r---\r…` | "more than one document", after a **2.05 GB** peak | 0 |
| P37c | `# c\r%TAG !e! tag:` + 2 MiB prefix + `\r---\r` + 233,014 × `- !e!x 1\r` (4 MiB) | **`memory allocation of 2097157 bytes failed`** (abort) | 0 |
| P37 small | as P37 `\r` with a 256-byte prefix and 64 nodes (854 bytes) | `Ok`, 2.4 MB | 0 |
| BOM | `EF BB BF` + `%TAG …` | refused: `yaml_serde` sets UTF-8 encoding, so the BOM is skipped as one column and `%` is at column 1 | consistent with the pre-pass rule (BOM = one column) |
| UTF-16 | `FF FE` + UTF-16LE of a `%TAG` document | refused: "invalid leading UTF-8 octet" | — |

libyaml-rs: `IS_BREAK` is `\r`, `\n`, `C2 85`, `E2 80 A8` and `E2 80 A9` (`macros.rs` L253-265). `SKIP_LINE` resets
`mark.column` to 0 for each of them (`scanner.rs` L41-56), and `fetch_next_token` reads a directive at
`column == 0 && '%'` (L234). On the red commit, `digest_of` of `# c\r%TAG !e! tag:example.com,2026:\r---\ra: !e!x 1\r`
and of its NEL, LS and PS variants is `Ok` (a diagnostic in the scratch test below).

Admitted-path shapes without a directive, 4 MiB each unless noted (`yaml_serde`, then a libyaml-rs events-only loop
as the alias pass would run it):

| Shape | `yaml_serde` | events-only scan | Verdict |
|-------|--------------|------------------|---------|
| `- a` lines (reference) | 0.33 s, 244 MB | 1,048,582 events, 0.13 s | — |
| `- !!a` lines (`!!` prefix on every node) | 0.23 s, 143 MB | 699,056 events, 13.3 MB of tag copies (freed one by one), 0.11 s | linear |
| `k: [` + `!!a,` × n + `a]` | 0.34 s, 211 MB | 1,048,584 events, 19.9 MB of tag copies, 0.13 s | linear (densest tag copies; 4.75 × the document) |
| `k: [` + `!<a> a,` × n + `a]` (verbatim) | 0.24 s, 161 MB | 599,185 bytes of tags, 0.11 s | linear |
| `k: [` + `!!map {},` × n | 0.24 s, 141 MB | — | linear |
| unique anchors `- &a<i> x`; a 1 MiB anchor name aliased twice (3 MiB) | 0.28 s, 109 MB; 23 ms, 9 MB | — | linear (each name copy is spelled in the text) |
| `k: [&a a,…]`; `k: [&a x,*a,*a,…]` (1.4 M aliases, within budget) | 0.31 s, 196 MB; 0.35 s, 279 MB | — | linear |
| flow keys `k: {a<i>: 1,…}`; `k: [a: 1,…]`; duplicate keys `k: {a: 1,…}`; `k: [? a,…]` | 0.29 s, 161 MB; 0.96 s, 773 MB; 0.42 s, 216 MB; 0.73 s, 932 MB | `[? a,…]`: 4,194,306 events, 0.19 s | linear; `[? a,…]` is the costliest alias-free shape measured (about 222 bytes of peak per byte, 1 event per byte) |
| `"\L…"`, `"\x01…"`, `"\U0010FFFF…"`, plain 4 MiB scalar | 49 ms, 25 MB (6 MiB value, 1.5 ×); 25 ms, 16 MB (JSON 6.3 MB); 22 ms, 11 MB; 31 ms, 19 MB | — | the 1.5 × bound of the byte cap holds; replay counts `data.scalar.length`, the decoded length |
| `%YAML 1.2` + `- a` lines | 0.30 s, 244 MB | — | same as without |
| 4 MiB of `---\na\n` documents; `a: 1` + `---` + 4 MiB second document (plain; `!!a` tags) | 0.1 ms; 0.25 s, 137 MB; 0.18 s, 94 MB | — | the loader stops after the second document: linear |
| within budget: `a: &a [? a ×65,536]` + 23 aliases (262 kB, 6.03 M replayed events) | 0.53 s, 779 MB | — | replay stays below the alias-free worst case (932 MB), as "at most its own events plus 6,291,456 replayed ones" implies |

### Red-commit safety and base-buildability (scratch copies via `git archive`)

T030-R2's four functions and helpers were written as specified and appended to a scratch `parse_bound.rs`. Every
document was asserted under 1 kB, and the digest twins compare `digest_of`. Debug build, `ulimit -v` 4 GB:

- **Red commit (HEAD `141b5345` code):** exit 101 in 0.08 s. Each function fails on its first detail assertion, with
  no signal, abort or allocation failure:
  - function 1: `laughs()`, `"not YAML (repetition limit exceeded)"` ≠ `BYTES`;
  - function 2: `tag()` + `---\na: !e!x 1\n`, `None` ≠ `TAGS`. The first document parses (`Ok`, the expanded tag
    accepted untyped);
  - function 3: `tag()` + `---\n` + `laughs()`, the repetition limit ≠ `TAGS`;
  - function 4: `long_head(X)` + `p: *b5\n`, the repetition limit ≠ `BYTES`.

  The other refused cases were run with the refusal assertion softened, keeping the guards strict:
  - the `%TAG`-in-a-second-document case and the block-scalar-header case each give "more than one document" at
    once, on documents of a few dozen bytes. The declared-unused case, `%YAML` + `tag()`, and the 850-byte U16 shape
    parse `Ok` (about 17 kB of tags);
  - I25's `x: &a 1\ny: &a [*a, &g 5]\n` and P30 are `Ok`, and every budget document gives the repetition or recursion
    limit within milliseconds;
  - every guard and digest twin of the four functions holds (`4 passed`). These include `%YAML 1.2\n---\na: 1\n` =
    `digest_of(b"a: 1\n")`, `a: !!str 1`, the C4 quoted case, block content and comment.
- **Scaffold (`ba1759ae`, the four final phase 3 test files overlaid):** the four functions fail on assertions:
  - functions 1 and 4: `"not JSON (…) and not YAML (repetition limit exceeded)"`;
  - function 2: `None`;
  - function 3: the scaffold has no nesting pre-pass, so its first case gives the repetition limit ≠ `TOO_DEEP`.

  No abort.
- **Phase base (`6907b9e6`, the same overlay):** `cargo test -p studio-core --test parse_bound --frozen --no-run`
  gives exactly one error, `E0432`, at the `use` of `spawn_supervisor_with_hooks` / `SupervisorHooks`. That matches
  T042-R2.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| U17 | Underspecification | HIGH | plan.md:L494-500 (R2-02: "a line that starts with `%TAG` at column 0"); research.md:L169-171 (R6); tasks.md:L635-638 (T034-R2: "the nesting count as today plus the directive check"), L573-583 (T030-R2 function 2, no case with another line break); crates/studio-core/src/contract.rs:L312 (`bytes.split(\|b\| *b == b'\n')`), L260 (`\r` treated as a blank) | FR-007 refuses a document that "contains a `%TAG` directive". The plan's definition of a directive line is narrower than libyaml's. libyaml starts a line at column 0 after `\r`, NEL (`C2 85`), LS (`E2 80 A8`) and PS (`E2 80 A9`) as well as `\n` (`macros.rs` L253-265, `scanner.rs` L41-56, L234). The pre-pass that T034-R2 extends sees one line where libyaml sees several. P37: the U16 shape with `\r`, NEL, LS or PS breaks (334-350 kB) gives `Ok` with a 2.05 GB peak. With `\r` at 4 MiB, `yaml_serde` aborts the host on an allocation failure. The second-document variant does the same before its error. A line-start check also cannot see `--- \|\r%TAG …`, because the scan returns at a block-scalar header and ignores the rest of its physical line. This reopens U16 through a different spelling. No operator decision is needed: the spec already refuses the directive. | In plan.md R2-02, R6 and T034-R2, define a line as libyaml does: the textual pre-pass splits lines at `\r\n`, `\n`, a lone `\r`, NEL, LS and PS (one splitter, used by the nesting count and the directive check alike, so the quote and block-scalar state follows libyaml's lines too; every existing `parse_bound` case must still pass). Add to T030-R2 function 2, each exactly `TAGS`: `# c\r` + `%TAG !e! tag:example.com,2026:\r---\ra: !e!x 1\r`, and the same with `\u{85}`, `\u{2028}` and `\u{2029}` as the break. All four are red-safe: on the red commit each parses `Ok` in microseconds (verified), so the function still fails on its first assertion. A possible backstop, not required: the alias pass refuses at a DOCUMENT-START event that carries a tag directive, before any node event. It would have to read the second document's start as well. |
| C7 | Coverage | MEDIUM | tasks.md:L713-717 (T041-R2: "a 4 MiB flow sequence `[!!a,!!a,…]`"); plan.md:L586-588 ("with the densest default-handle tag shape as a check of the linear claim") | The shape as written never reaches libyaml. It starts with `[`, so `parse_document` sends it to `serde_json` only: the red-commit diagnostic gives `"not JSON (expected value at line 1 column 2)"`. Even behind a key, a closing `!!a]` is a libyaml error ("did not find expected whitespace or line break … while scanning a tag"), because a tag may be followed by `,` but not by `]`. The measurement would time an immediate refusal and give no evidence for the plan's claim that tag copies stay linear. | Use `k: [` + `!!a,` × n + `a]\n`, filled to 4 MiB: measured at 0.34 s, 211 MB, 1,048,584 events and 19.9 MB of tag copies, the densest default-handle shape found (block `- !!a` lines: 143 MB). Require its outcome to be `parsed`. |
| A4 | Ambiguity | LOW | plan.md:L93, L95, L290, L490, L520-521, L576; spec.md:L293; research.md:L164, L253, L283; data-model.md:L36; contracts/rust-api.md:L44; tasks.md:L465, L473, L476, L686, L756, L1112 | "U16 (a)" refers to the gate's option list, where (a) was "refuse every `%TAG`". In the 97b9f6a7 analysis report that U16 cites, (a) is the prefix-length cap and refusing every directive is (b). "Not chosen: … (U16's other options)" does not say which letters they had. | Define the label once, in plan.md L490: "**R2-02, U16 (the gate's option (a), refuse every `%TAG` directive; listed as option (b) in the 97b9f6a7 analysis report): every `%TAG` directive is refused.**". At L520-521: "Not chosen: the report's (a), a cap on prefix length, and its (c), a textual count of prefix length × handle uses, and the first record's limit of 16." Elsewhere write "U16 (refuse every `%TAG`)" in place of "U16 (a)". The first record of R2-02 also called refusing every `%TAG` its option (a), so "R2-02 option (a), now chosen" would read consistently as well. |
| I26 | Inconsistency | LOW | tasks.md:L609 (T030-R2 function 4: "`D` is the 90-byte description"); research.md:L285 ("a 90-byte description") | The description `A problem details object as defined by RFC 9457 and returned with every 4xx and 5xx response.` is 93 bytes. The other figures are right for 93: `shared_text` 188 bytes, `expanded_text` 665, aliases 24 events and 456 bytes = 4 × (4 + 6 + 11 + 93). An implementer who asserts the stated length gets a false failure (it happened in the scratch build). | Change "90-byte" to "93-byte" in both places. |
| I19 | Inconsistency | LOW | research.md:L484 (R11 leftover-parse row); crates/studio-core/README.md Known limits | Carried forward unchanged: both still say that `%TAG` and aliases are not bounded by the pre-pass. These are pending edits of T040-R2 and T041-R2, which name them. | None beyond T040-R2 and T041-R2. |
| U9 | Underspecification | LOW | tasks.md:L353-362 (T029); research.md R5 Test; quickstart.md:L51 | Carried forward unchanged: T029 asserts only the total after `stop()` (3), which merges US5 scenarios 4 and 7. | Optional: also assert `count == 2` after the drained `Stopped`. |
| A2 | Ambiguity | LOW | research.md:L133-135 (R6) | Carried forward unchanged: "over-counts" and "a lower bound on true YAML depth" read as contradictory. | Reword to "not an upper bound". |
| I6 | Inconsistency | LOW | research.md:L268 (R6 Tests case 3); quickstart.md:L52; tasks.md:L380 (T030 case 3) | Carried forward unchanged: only T030 carries the qualifier "starts at column 0 and has no other block indicator" for the admitted 128-level line. | Add the qualifier to R6 case 3 and to the quickstart row. |

### Previous findings

| ID (sev.) | Status | Evidence |
|-----------|--------|----------|
| U16 (HIGH) | **Resolved by design and by tests**, for `\n` lines (operator: refuse every `%TAG`; see A4 for the label). A gap remains for other line breaks (U17) | FR-007 and US5-1 say "a `%TAG` directive". plan.md R2-02 L490-521 gives the reason (per-node prefix copy, libyaml-rs `parser.rs` L500-524), the whole-stream scope, the C4 handling and the 18-byte bound for default handles. The pass-cost and Risks claims are updated (L572-595). T030-R2 function 2 covers the used, unused, `%YAML`-led, second-document and block-header cases and an 850-byte U16 shape; guards cover `!!str`, a quoted column-0 line, block content and a comment. Function 3 covers precedence with one directive. T041-R2 times the P36c refusal (but see C7). All verified red-safe above |
| L17 (LOW) | **Resolved** | plan.md L466-477 and § Risks L598-605; T034-R2 L644-646 (the `#![deny(unsafe_op_in_unsafe_fn)]` line beside the clippy deny); T042-R2 L736-743 (the grep names both lints, and a second negative run expects E0133, with the case of a wrapper without `unsafe fn` handled) |
| A3 (LOW) | **Resolved** | plan.md L365-373: replay only compares or borrows a tag; only a resolved `!`-local tag goes through `visit_enum`; verbatim and `!!` tags are accepted untyped. Probes agree: `- !!a`, `!<a> a` and `!!map {}` give `Ok` |
| I25 (LOW) | **Resolved** (decided: events detail kept, reasoning corrected) | plan.md L390-399 now gives both readings of an open slot and why refusing at the alias is right (both outcomes are refused; no lookahead). T034-R2 L657-658 agrees. T030-R2 function 1 adds `x: &a 1\ny: &a [*a, &g 5]\n` with `BUDGET`, which is `Ok` on the red commit and decided after the function's first failing assertion |
| I23, U15, L16, I24 | Resolved earlier; `141b5345` keeps their cases (every guard and digest twin re-run above) | |
| U11-U14, I20-I22, C6, I16, C3, I17, U10, C4, I18, C5, U8, I14, I15, I7, I8-I13, U5-U7, A1, I5, C1, C2, I1-I4, U1-U4 | Resolved or decided earlier; unchanged | |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 route-classification | Yes | T002, T003, T005, T006, T010, T011 | phase 1 approved |
| FR-002 digest-is-unavailable | Yes | T014, T015, T019 | |
| FR-003 pin-unreadable-kind-and-docs | Yes | T014, T015, T019, T023, T024, T025 | |
| FR-004 stream-generation | Yes | T014, T016, T021, T023, T024, T025 | |
| FR-005 terminal-state-after-panic | Yes | T002, T004, T007, T008, T010, T011, T012 | phase 1 approved |
| FR-006 retry-drain | Yes | T029, T036, T041 | U9 optional |
| FR-007 parse-bound (nesting, alias budget, `%TAG`) | Yes | T030, T034, T035, T040, T041; T030-R2, T034-R2, T040-R2, T041-R2, T042-R2 | U17 (directive after a non-`\n` break), C7 |
| FR-008 owner-scan-off-worker | Yes | T027, T028, T031, T037, T041 | D2 |
| FR-009 transient-spawn-retry | Yes | T028, T032, T038, T039 | D2 |
| FR-010 supervisor-pin-mapping | Yes | T015, T020 | |
| FR-011 loopback-refuses-port-0 | Yes | T014, T017, T018, T022 | D1 |
| FR-012 scratch-and-claim-dirs | Yes | T043, T044, T047, T048, T051 | D3 |
| FR-013 fake-out-of-release | Yes | T009, T045, T046, T048, T051, T053 | |
| FR-014 no-dependency-on-tests | Yes | T043, T047, T053 | D3 |
| FR-015 no-unread-logs | Yes | T045, T049 | |
| FR-016 readiness-race-integration | Yes | T050, T052 | |
| FR-017 red-first-evidence | Yes | T013, T026, T042, T030-R2, T042-R2, T053 | the fix-round red fails on assertions on the red commit and on the scaffold, and gives `E0432` only on the base (verified) |
| FR-018 phase-1-holds-FR-001-FR-005 | Yes | T001-T013 | |
| SC-001 items-traceable | Yes | item table, T053 | |
| SC-002 panic-terminal-1s | Yes | T004, T012 | |
| SC-003 parse-4MiB-budget | Yes | T030, T041, T041-R2, T042-R2 | U17 leaves a host abort after the deadline for `\r`/NEL/LS/PS directives |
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
| `Actual.Unparseable.detail` (pre-pass details) | data-model.md § Actual | T030, T034, T030-R2, T034-R2 | consistent: the five details (`"nesting deeper than 128"`, `"%TAG directive"`, `"alias expansion over 6291456 events"`, `"alias expansion over 4194304 bytes"`, `"alias expansion through a reused anchor name"`) match in spec, data-model, plan, R6, contracts, quickstart and tasks; no trace of the withdrawn count detail |
| `ChangeStream.endpoint` / `ChangeStream.generation` | data-model.md § ChangeStream | T014, T021 | consistent |
| `ServiceEndpoint.loopback` | data-model.md § ServiceEndpoint::loopback | T014, T017, T022 | consistent |
| `SupervisorHooks.ownership_probe` | data-model.md § SupervisorHooks and spawn_supervisor_with_hooks | T028, T031, T037 | consistent |
| `SupervisorHooks.spawn_fault` | same | T028, T032, T038 | consistent |
| `SupervisorConfig.hooks` | removed by D2 | — | no task or artifact still names it |

**Constitution Alignment Issues:** none.

- VIII: the fix round's red commit is test-only, in `tests/`, and verified: it fails on detail assertions, without
  exhausting memory, on the red commit and on the scaffold, and adds no base build error. The U17 cases proposed above
  keep that (each parses `Ok` in microseconds on the red commit).
- III: no file under the repository's `contracts/` changes.
- IX: U16's change carries the operator and the relaying session in every artifact. U17 needs no operator decision,
  because FR-007 already refuses the directive; A4 asks only for a clearer label.
- VII: this report names no absolute or temporary path. The scratch copies lived outside the repository and were
  removed.

**Unmapped Tasks:** none.

**Metrics:**

- Total Requirements: 26 (FR-001 to FR-018, SC-001 to SC-008)
- Total Tasks: 57 active (T001 to T053 with T033 removed, plus T030-R2, T034-R2, T040-R2, T041-R2, T042-R2)
- Coverage %: 100
- Ambiguity Count: 2 (A2, A4)
- Duplication Count: 0
- Critical Issues Count: 0

### Next Actions

- No CRITICAL finding. Resolve the HIGH before the fix round starts (T030-R2), because T034-R2 implements the
  directive check "exactly as plan.md defines it":
  - U17: define a pre-pass line as libyaml does (`\n`, `\r\n`, lone `\r`, NEL, LS, PS) in plan.md R2-02, R6 and
    T034-R2. Add the four red-safe break variants to T030-R2 function 2. No operator decision is needed.
- MEDIUM, in the same edit: C7, replace T041-R2's `[!!a,!!a,…]` with `k: [` + `!!a,` × n + `a]`, required to be
  `parsed`.
- LOW: A4 (label wording as suggested) and I26 (93-byte) can go into the same edit. I19 stays with T040-R2 and
  T041-R2. U9, A2 and I6 can wait.
- Holding without change: U16 (for `\n` lines), L17, A3 and I25 resolved; I23, U15, L16 and I24 still hold; red-commit
  and scaffold safety of every planned document; phase 3 base-buildability (`E0432` only); every other admitted shape
  measured linear (default and verbatim tags, anchor names, flow keys, escapes, `%YAML`, multi-document streams).
