# Squad round 1: fixes 1

Applies the 16 confirmed fixes and the 3 operator fork decisions of `refute.md`. Duplicates are resolved through the
row they were grouped under.

| ID | Resolution | Where |
|----|------------|-------|
| PLAN-CI-PERF-1-002 | fixed | plan.md phase 3 (index.js import in the red commit; acceptance: `pnpm test:scripts` names the crate-names tests, red then green); research.md R5; quickstart.md §5 |
| PLAN-CI-PERF-1-003 | fixed | research.md R4, R5 (Node built-ins only); plan.md source tree and Risks; quickstart.md intro and §5 (hygiene run with no `node_modules`, `yaml`/`ajv` from the locked fetch) |
| PLAN-CI-PERF-1-006 | fixed | quickstart.md §5 (`gate-proof.mjs local --only hygiene` / `--only rust`; `leg` only as what CI runs); plan.md phase 4 |
| PLAN-CORRECTNESS-1-001 | fixed | research.md R6 US2-4 (child-process re-exec test, `env_clear()`, new variable resolved, old variable alone → `NotFound` from the `PATH` step); plan.md source tree and phase 2; quickstart.md §4 |
| PLAN-CORRECTNESS-1-003 | decided: (b) | plan.md precondition 3, Constitution Check VII, phases preamble, Risks; research.md R8 (base findings recorded; no finding beyond them per phase; landing unchanged); quickstart.md §1 |
| PLAN-CORRECTNESS-1-004 | fixed | research.md R4 `EXCLUDED` items 4 (anchored allow-list and test lines) and 7 (the FR-012 leg object only) and matcher cases; data-model.md "Exclusion and allowed form" |
| PLAN-CORRECTNESS-1-005 | fixed | research.md R4 (`{ rule, file, line, message }`, fixed withheld message), R5; data-model.md "Finding"; contracts/names.md §2 (`FINDING [old-crate-name] <path>:<line>: <message>`) |
| PLAN-CORRECTNESS-1-006 | decided: (b) | spec.md Input, US4 Independent Test and scenario 1, SC-005; contracts/names.md §1 (README host line as prose); plan.md phases 3 and 4; quickstart.md §7 (placeholder substitution, bounded reads, SIGTERM, host line not run until #20) |
| PLAN-CORRECTNESS-1-007 | fixed | data-model.md crate-owned rows (scenario and count files, usage and stdout, process-name needle, argv0 match, stub usage, stderr prefixes, stub temp dirs) and consistency rule; plan.md source tree and phase 2 (same green commit for `[[bin]]`, scenario/count names, needle) |
| PLAN-DOCS-HYGIENE-1-001 | fixed | contracts/names.md §1 (exact README note text using fragments only); research.md R4 matcher case; plan.md phase 3 |
| PLAN-DOCS-HYGIENE-1-002 | fixed | plan.md phase 4 and Constitution Check VII; quickstart.md §8 (`redact-sandbox-paths.sh --in-place`, then a hygiene run as the evidence commit's acceptance) |
| PLAN-DOCS-HYGIENE-1-003 | fixed | plan.md source tree and phase 3 (`docs/hygiene.md` `old-crate-name` entry; `docs/ci.md` hygiene row names the check; rename edit a no-op) |
| PLAN-FRESH-1-002 | fixed | plan.md source tree, Constitution Check VIII and phase 4 (red: descriptor test expects the leg at index 18); research.md R7 (leg appended at the end); data-model.md plant leg |
| PLAN-FRESH-1-006 | fixed | research.md R4 mask (b) bounded, negative cases for the plural and a letter before `the`; data-model.md |
| PLAN-FRONTEND-1-001 | fixed | research.md R5 (default branch over `listFiles(root)` only; not in `scanFiles`/`scanText`, `DEFAULT_STATIC`, `--storybook-static`, `--scan-dir`, `--record`; runner test); contracts/names.md §2; plan.md phase 3 |
| PLAN-RUST-HOST-1-003 | fixed | research.md R6 US2-2 (non-default old-header values, positive control with the new header); plan.md phase 2; quickstart.md §4 |
| PLAN-SECURITY-1-001 | fixed | research.md R4 mask (a) bounded (record path alone or `/` + non-`..` segments, ending at a non-path character) with negative cases; data-model.md |
| PLAN-SECURITY-1-003 | decided: (a) | contracts/names.md §1 (old variable "ignored: discovery goes on to the `PATH` search"; README note and `discovery.rs` module doc text); data-model.md state rule; plan.md source tree and phase 2 |
| PLAN-SECURITY-1-005 | fixed | research.md R4 (line break `\r?\n` in group separators and mask (b); CRLF matcher cases); data-model.md |
