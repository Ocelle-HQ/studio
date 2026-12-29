# Data model: evidence records (mission 028)

Every record lives in `specs/028-hygiene-leg-cpu/evidence/`, is JSON or plain text, passes
`tooling/speckit/bin/redact-sandbox-paths.sh`, and holds no absolute path (plan D12). Times are seconds with three
decimals; digests are `sha256:<hex>` of the exact bytes.

## Machine (embedded in every measurement)

| Field | Meaning |
|---|---|
| `cpus` | `os.availableParallelism()` |
| `model` | first CPU model string (`os.cpus()[0].model`) |
| `node` | `process.version` |
| `timer` | `/usr/bin/time` or `bash time`, as used |
| `where` | `local` (any developer machine or container) or `ci` |

## `baseline.json` (D1)

| Field | Meaning |
|---|---|
| `revision` | the `main` commit holding PR #178 that phase 1 starts from |
| `scanner` | list of `{path, blob}` for `scripts/check-hygiene.mjs` and every module under `scripts/` it imports |
| `pr178_ci` | the operator's baseline: two runs of `{job_id?, leg_ms, clean_run_s, run_sum_s}` (341 571 / 282 / 1 322 and 327 506 / 263 / 1 259) |

## `equivalence.json` (D4, FR-006, FR-007, SC-004)

| Field | Meaning |
|---|---|
| `baseline` | revision of the baseline scanner |
| `head` | revision of the new scanner |
| `env` | the fixed environment (git config isolation, `HOME`, per-case `HYGIENE_*` presence; values withheld) |
| `cases[]` | one per compared run: `{tree: "clean" \| "plant:<id>" \| "fixture:<name>", mode, argv, baseline: {stdout, exit}, new: {stdout, exit}, same}` with `stdout` a digest |
| `differences` | count of cases with `same: false` (0 required) |
| `control` | `{rule, exit, first_difference: {tree, mode}}`; `exit` must be 1 |

Validation: every plant id of `gates/plants/hygiene/plant.json` appears once as `plant:<id>`; every fixture in every
mode it applies to appears; `differences == 0`; `control.exit == 1`.

## `cpu.json` (D6, D11, FR-009, SC-001)

| Field | Meaning |
|---|---|
| `machine` | Machine |
| `scan` | `{baseline: {revision, runs: [{user, sys}]}, new: {revision, runs: [...]}, median_baseline, median_new, reduction}`; `reduction = 1 - median_new / median_baseline` (≥ 0.40 for SC-001) |
| `test_scripts_added` | `{base: {runs}, head: {runs}, added_cpu_s}` for D6's ≤ 5 s bound |

## `leg.json` (D11, FR-010, FR-015, FR-016, SC-003, SC-007)

| Field | Meaning |
|---|---|
| `local[]` | `{machine, revision, label: "phase-1-base" \| "phase-1-head" \| "phase-2-head", runs: [{leg_s, cpu_s, ok}]}` |
| `test_scripts[]` | `{machine, revision, label, runs: [{wall_s, cpu_s, tests}]}` |
| `sc007` | for each of test:scripts wall, leg time, leg CPU: `{phase1_median, phase2_median, ratio}`; each `ratio ≤ 1.05` |
| `ci[]` | `{revision, job_id, leg_ms, clean_run_s, run_sum_s}`, two at the final head |
| `sc003` | `{both_within_300s, improvement_vs_baseline_s, floor_s}` |

## `phase-2-before.json` and `phase-2-after.json` (D9, FR-011, FR-015)

| Field | Meaning |
|---|---|
| `machine`, `revision` | as above |
| `files[]` | `{path, kind: "file" \| "directory-suite" \| "file-in-suite", wall_s, tests}` sorted by `wall_s` descending |
| `slowest` | path and wall time of the slowest separately run file or suite |
| `target_s` | SC-002 as the operator set it (only in `after`) |

## `test-inventory-phase-1.txt` and `test-inventory-control.txt` (D10, FR-012, SC-005)

One line per test, `<suite> > … > <name>`, sorted (byte order), duplicates kept, then a final line `count: <n>`. The
control file records the compare tool's failing output for the deleted test.
