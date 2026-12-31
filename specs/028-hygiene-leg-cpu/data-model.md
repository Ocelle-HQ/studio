# Data model: evidence records (mission 028)

Every record lives in `specs/028-hygiene-leg-cpu/evidence/`, is JSON or plain text, passes
`tooling/speckit/bin/redact-sandbox-paths.sh`, and holds no absolute path and never the OS username of the run
(plan D12). Times are seconds with three decimals; digests are `sha256:<hex>` of the exact bytes.

Validation for every evidence file and for the expected fixture file: neither holds `userInfo().username` of the run
that wrote it (when 4 or more characters); the equivalence tool's tests assert this for what `record` and
`compare --evidence` write.

## Machine (embedded in every measurement)

| Field | Meaning |
|---|---|
| `cpus` | `os.availableParallelism()` |
| `model` | first CPU model string (`os.cpus()[0].model`) |
| `node` | `process.version` |
| `timer` | `/usr/bin/time` or `bash time`, as used |
| `where` | `local` (any developer machine or container) or `ci` |

## Diff check (embedded as `diff_check` in `equivalence.json` and `leg.json`)

| Field | Meaning |
|---|---|
| `base` | revision the diff starts from |
| `head` | revision the diff ends at |
| `checks[]` | `{item, paths, command, result: "pass" \| "fail", notes}`, one per rule the task names; `paths` the repository paths (or pathspecs) the item covers, `command` the git command run (relative paths only), `notes` what changed when `result` is `fail` |
| `ok` | `true` exactly when every `checks[].result` is `pass` |

Validation: `base` and `head` are commits of the mission's branch history; every rule the recording task names has
one `checks[]` entry; `ok` agrees with `checks[]` and must be `true`.

## `baseline.json` (D1)

| Field | Meaning |
|---|---|
| `revision` | the `main` commit holding PR #178 that phase 1 starts from |
| `scanner` | list of `{path, blob}` for `scripts/check-hygiene.mjs` and every module under `scripts/` it imports |
| `main_ci` | the baseline CI runs at the baseline revision (`main` 31f51699, operator decision (a), 2026-12-29, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck): two runs of `{sha, run_id, run_attempt, job_id, conclusion, leg_ms, clean_run_s, node_test_plant_s, run_sum_s}`, run 52614443800, job `Gate: proof (hygiene)`, both `success`: attempt 1, job 162812759095 (397 149 / 294.712 / 295.614 / 1 564.161) and attempt 2, a re-run of that job, job 162818079389 (311 234 / 260.250 / 259.755 / 1 220.909); SC-003's improvement is measured against these |
| `pr178_ci` | the PR #178 reference (b9883493, 29 plants), not the baseline: two runs of `{job_id?, leg_ms, clean_run_s, run_sum_s}` (341 571 / 282 / 1 322 and 327 506 / 263 / 1 259) |

## `equivalence.json` (D4, FR-006, FR-007, SC-004)

| Field | Meaning |
|---|---|
| `baseline` | revision of the baseline scanner |
| `head` | revision of the new scanner |
| `scanners` | `{baseline: {dir_label, blobs: [{path, blob}]}, new: {...}, control: {..., emitter}}`: the git blob ids of every module of the D1 set (`scripts/check-hygiene.mjs` and every module it imports under `scripts/`, the same list as `baseline.json`'s `scanner`) as each side loaded it; `emitter` is the repository path of the module the control rule was disabled in (`dir_label` is a fixed label, never a path) |
| `env` | the fixed environment (git config isolation, `HOME` set, per-case `HYGIENE_*` presence; values withheld; `username_forbidden` boolean only, never the name) |
| `cases[]` | one per compared run: `{tree: "clean" \| "plant:<index>:<expectFailPattern>" \| "fixture:<name>", mode, argv, expected_exit, baseline: {stdout, count_line, exit}, new: {stdout, count_line, exit}, same}` with `stdout` a digest and `count_line` the closing count line (plants and the clean tree only) |
| `scanner_refused` | number of plant cases with `expected_exit: 1` |
| `differences` | count of cases with `same: false` (0 required) |
| `control` | `{rule, exit, first_difference: {tree, mode}}`; `exit` must be 1 |
| `diff_check` | Diff check (below) of phase 1 from `baseline` to `head` (T019): `checks[]` covers the D8 functions, `gates/`, `.github/`, `pnpm-lock.yaml`, the allow list, rule exceptions, finding texts and existing tests, plus `expected_file_commits` (the number of commits listed by `git log --oneline <baseline>..<head> -- scripts/hygiene/fixtures/equivalence-expected.json`) |

`expected_exit`: 0 for the clean tree; for a plant, 1 when its `expectFailPattern` matches the baseline scanner's
stdout (the plants the scanner refuses), else 0; for a fixture case, the exit recorded in the expected file.

Validation: the plant cases are exactly the entries of `gates/plants/hygiene/plant.json` (plant.json has no ids: one
case per index, same count, each `expectFailPattern` equal to the entry's); every fixture in every mode it applies to
appears; on the clean tree and every plant both sides exit 0 or 1, never 2, with a non-empty count line, and their
exit equals `expected_exit`; `scanner_refused` equals the number of plants the pooled leg sees refused by the scanner
(28 at the baseline, spec Background), checked by the reviewer; `scanners.baseline.blobs` equal
`baseline.json`'s `scanner` (same paths, same blobs), `scanners.new.blobs` equal HEAD's for the same module set,
`scanners.control.emitter` is the module of that set that emits the control rule (by the D6 rule extraction), and
`scanners.control.blobs` differ from HEAD's in that module and equal HEAD's in every other; `differences == 0`;
`control.exit == 1`; `diff_check.ok == true` and `diff_check.expected_file_commits == 1`.

## `scripts/hygiene/fixtures/equivalence-expected.json` (D4, D6; not evidence, not redacted)

| Field | Meaning |
|---|---|
| `baseline` | `{revision, scanner: [{path, blob}]}`; must equal `evidence/baseline.json` |
| `in_process[]` | `{fixture, options, findings: [{rule, file, line, message}]}`; `options` is the option set passed to `scanText`, `{}` (default, as the contract gate calls it) among them |
| `cli[]` | `{fixture, mode, argv, stdout, exit}`; `argv` relative to the fixture root (the `cwd` and `--root`), `stdout` the complete text including the count line |

Validation: written once by `record --baseline` (exactly one commit touches it from the baseline to the phase head);
no absolute home, user or temporary path, no drive letter, not the OS username; every rule id the scanner can emit
(D6 extraction) appears at least once.

## `cpu.json` (D6, D11, FR-009, SC-001)

| Field | Meaning |
|---|---|
| `machine` | Machine |
| `scan` | `{argv, baseline: {revision, runs: [{user, sys, exit, count_line}]}, new: {revision, runs: [...]}, median_baseline, median_new, reduction}`; `argv` is the identical `--root <repository root>` form (path redacted); every run exits 0 with a zero count; `reduction = 1 - median_new / median_baseline` (≥ 0.40 for SC-001) |
| `new_tests_cost` | `{files: [the four phase 1 test files], runs: [{user, sys}], median_cpu_s}`; `node --test` over those files alone, at least 5 runs; `median_cpu_s ≤ 5` (D6) |

## `leg.json` (D11, FR-010, FR-015, FR-016, SC-003, SC-007)

| Field | Meaning |
|---|---|
| `local[]` | `{machine, revision, label: "phase-1-base" \| "phase-1-head" \| "phase-2-head" \| "final-head", gate: "hygiene" \| "contract", runs: [{leg_s, cpu_s, ok}]}`; SC-007 heads have at least 7 runs each |
| `test_scripts[]` | `{machine, revision, label, runs: [{wall_s, cpu_s, tests}]}`; at least 5 runs per SC-007 head |
| `sc007` | for each of test:scripts wall, leg time, leg CPU: `{phase1_median, phase2_median, phase1_range, phase2_range, ratio, verdict}`; `verdict` is `pass` (`ratio ≤ 1.05`), `fail` (`ratio > 1.05`, ranges disjoint) or `inconclusive` (`ratio > 1.05`, ranges overlap; goes to the operator, never a pass) |
| `ci[]` | `{sha, run_id, run_attempt, job_id, conclusion, leg_ms, clean_run_s, run_sum_s}`, two at the final head: the same `run_id` and `sha`, attempts differing (the second a re-run of the job), both `completed` with `conclusion: "success"` (as the baseline `main_ci` runs); a run with any other conclusion is not an SC-003 measurement |
| `diff_check` | Diff check (below) of phase 2 from the phase 1 head to the phase 2 head (T029): `checks[]` covers the allowed change set (test files, the `test:scripts` list, directory `index.js` files, the feature's own records under `specs/028-hygiene-leg-cpu/`), unchanged test names, suite paths and assertions, and no change under `gates/`, `.github/`, `scripts/hygiene/rules.mjs`, `scripts/check-hygiene.mjs` or `pnpm-lock.yaml`; validation `ok == true` |
| `sc003` | `{both_within_300s, improvement_vs_baseline_s, floor_s, floor_inputs: {longest_ci_run_s, longest_ci_run_source, local_leg_cpu_s, local_leg_cpu_source}}`; `improvement_vs_baseline_s` is measured against `baseline.json` `main_ci`; `floor_s = max(longest_ci_run_s, local_leg_cpu_s / 4)`, the CPU term the total leg CPU measured locally at the final head with `--jobs 4` (a same-code local figure) |

## `phase-2-before.json` and `phase-2-after.json` (D9, FR-011, FR-015)

| Field | Meaning |
|---|---|
| `machine`, `revision` | as above |
| `files[]` | `{path, kind: "file" \| "directory-suite" \| "file-in-suite", wall_s, tests}` sorted by `wall_s` descending |
| `slowest` | path and wall time of the slowest separately run file or suite |
| `target_s` | SC-002 as the operator set it (only in `after`) |

## `test-inventory-phase-1.txt` and `test-inventory-control.txt` (D10, FR-012, SC-005)

One line per test (a TAP entry with YAML `type: 'test'`), `<suite> > … > <name>`, sorted (byte order), duplicates
kept, then a final line `count: <n>`, equal to the run's `# tests` line. Recorded at the phase 1 head, which already
holds `scripts/test-inventory.mjs` and its tests. The control file records the compare tool's failing output for the
deleted test.
