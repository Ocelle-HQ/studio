---
verify: 3
input_digest: sha256:dc3cdd0a10d654645da834c2af308b654813484d482403004ff1a1f291bfa671
---

# Squad round 1: verify 3

Re-checked after the spec check 2 fixes (commit 9618e5d, `reviews/spec/check-2-fixes.md`). Diff since verify 2:
R13 gains a `.pnpmfile.` path mentioned anywhere except after `rm` (SPEC-2-02 (a)), and R14 gains `HOME` being set,
whole name only (SPEC-2-01). These changes appear in spec.md, research R-01 / R-02, the contract tokens and rules,
data-model, plan Constraints / Design 3 / SPEC-1-02, and quickstart step 1. Checks against the rows below:

- FR-011 / SC-003 still hold. The 10 scanned files (`.github/workflows|actions/**`, `package.json`, `.npmrc`, per
  `scripts/check-hygiene.mjs`) contain no `.pnpmfile.` path and no `HOME` assignment.
- Plants are unchanged. P3's `.pnpmfile-plant.cjs` does not start with `.pnpmfile.`, and P4's pattern is still the
  message part alone.
- The gate command (FR-013) mentions no `.pnpmfile.` path.
- The whole-name rule keeps `XDG_CONFIG_HOME` from also matching as `HOME`.

So no resolved row is reopened, and the R13 / R14 extensions stay within the forks' chosen option (a).

| ID | Status | Reason |
|----|--------|--------|
| PLAN-ARCHITECTURE-1-001 | resolved | Chosen (a): spec route table R13, FR-003 and SC-001 (14 of 14), Assumptions corrected; research R-01 records `pnpm add --help`, R-02 scopes the bare `--config` to the `pnpm add` / `install` / `i` segment (other tools' `--config <file>` excluded, US3 scenario 8) and matches the key names `configDependencies`, `globalPnpmfile`, `pnpmfile:`; contract token list and data-model groups agree. Re-checked: no R13 form in today's scanned places, so FR-011 holds. Spec check 2 extends R13 with `.pnpmfile.` paths not after `rm` (US3 scenario 9, SC-001), consistently across research R-02, contract and plan Design 3; none in the scanned places today. |
| PLAN-ARCHITECTURE-1-004 | resolved | plan Design 2, research R-03, data-model and contract Rules: a non-plain-object document (null for missing / empty / comments only, scalar, list) has no keys, no finding, never a throw; the null root workspace that `scripts/check-hygiene.mjs` keeps checking is handled, and § Source Code adds the missing / empty / list fixture cases. |
| PLAN-ARCHITECTURE-1-005 | resolved | Chosen (a): plan Design 9 and research R-01 Decision now take the part of `packageManager` before the first `+` and assert it equals `pnpm@11.18.0`; package.json:5 holds `pnpm@11.18.0+sha512.<hash>`, so the case passes on today's tree and fails on a version change, pointing at R-01; quickstart step 1 and plan Risks agree. The change touches only these lines; no new contradiction. |
| PLAN-ARCHITECTURE-1-006 | resolved | plan Design 10 adds `.pnpmfile.mjs` to the security area of `tooling/speckit/governance/classes.json` (listed in § Source Code, phase 4) and records `scripts/supply-chain/**` and `scripts/check-hygiene.mjs` as a follow-up issue for the landing pass, with the reason. |
| PLAN-ARCHITECTURE-1-007 | resolved | contract § Library extends spec 003 cli.md § Library with `checkPnpmfiles` and `checkWorkspaceHookKeys` (Node built-ins only, hygiene rule only); research R-05 says the same; baseline half resolved under PLAN-CI-PERF-1-003. |
| PLAN-CI-PERF-1-001 | resolved | Chosen (a): contract P4 is the message part alone, `age override: pnpmfile hook route: 'npm_config_pnpmfile'`, distinct from P1–P3; research R-04 and the contract record "no ci.yml line numbers in plant patterns"; spec FR-009 and data-model state the P4 exception. |
| PLAN-CI-PERF-1-002 | resolved | plan Design 6, research R-04 "Plant patterns stay out of the clean output" and quickstart steps 1 and 4: test titles and passing-test output never quote a rule message or pattern, checked with `node scripts/gate-proof.mjs leg --gate hygiene`. |
| PLAN-CI-PERF-1-003 | resolved | research R-04 Budget and plan Technical Context use 30 s gate and 105 s for 23 plants (matching docs/ci.md, run 51049836905), ≈125 s for 27; Design 6 corrects the stale docs/ci.md Performance budgets row (84 s, 17 plants); quickstart step 4 checks SC-004 as written (each P1–P4 run stops at the detector, at most four more planted runs). |
| PLAN-CORRECTNESS-1-001 | resolved | research R-02 and the contract use the case-insensitive, separator-tolerant `(npm|pnpm)_config_(global[-_.]?)?pnpmfile`, with ignore forms excluded; spec R9 / R10 aligned with the spec edge case; R-01 records the round 1 probe; workflow `env:` block forms are covered by US3 scenario 2 and the unit cases for R1–R14. |
| PLAN-CORRECTNESS-1-003 | resolved | plan Design 6, phase 3 and § Source Code add `scripts/hygiene/hygiene.test.mjs`: four patterns appended (assembled from parts, existing index checks valid), overlay assertions for P1–P4, same commit as plant.json; research R-04 "Plant descriptor test" agrees. |
| PLAN-CORRECTNESS-1-004 | resolved | research R-04 table names overlays only and defers patterns to the contract; plan Design 6 names the contract. Contract P3 now carries `pnpmfile hook route: '--pnpmfile'`, distinct from the existing package.json plant, and no pattern needs a `:<line>` (`print()` omits the line when it is 0; P4 is the message part). |
| PLAN-DOCS-HYGIENE-1-002 | resolved | Chosen (a): spec FR-010 and US4 scenario 2 cover spec 003 FR-017, data-model `age override` row, US2 scenario 14 and the cli.md `checkAgeOverrides` pointer; plan Design 7 and § Source Code list those files; quickstart step 5 checks them. |
| PLAN-DOCS-HYGIENE-1-003 | resolved | quickstart step 4 names `node scripts/gate-proof.mjs` and docs/ci.md § Architecture and § Running the gates locally (both headings exist); the contract's first line names cli.md § `scripts/check-hygiene.mjs` (existing; new rule), the actual heading. |
| PLAN-FRESH-1-001 | resolved | spec R2, US1 scenario 4, Edge Cases and FR-001, research R-01 (Node resolution method and results row) and R-05, plan Design 1, data-model and the contract FR-001 row all match any listed path segment `/^\.pnpmfile\./i` outside node_modules/, with red cases for `.pnpmfile.cjs/index.js`, `.pnpmfile.cjs.js`, `.PNPMFILE.CJS`; P3's `.pnpmfile-plant.cjs` does not match. No tracked path matches today. |
| PLAN-SECURITY-1-001 | resolved | spec FR-013, US4 scenario 3 and SC-002; research R-06 and plan Design 8: the ci.yml hygiene step and every plant ciCommand become `node tooling/speckit/bin/sync-check.mjs && node scripts/check-hygiene.mjs && pnpm test:scripts && pnpm test:terminology` (the job installs nothing; yaml and ajv come from the locked fetch); hygiene.test.mjs command-order assertion next to the single-ciCommand check, docs/ci.md updated, P1 is a self-deleting tamper plant, quickstart step 3 runs the real gate command. The proof leg itself runs via `node scripts/gate-proof.mjs`. |
| PLAN-SECURITY-1-002 | resolved | Chosen (a): spec route table R14 (userconfig / globalconfig flags and `--config.` forms, `npm_config_*` / `pnpm_config_*` variables in any spelling, `XDG_CONFIG_HOME` when set), FR-003, FR-006, SC-001, Assumptions; research R-01 rows and R-02 matchers; contract R14 message rows and tokens. Re-checked: no R14 form in today's scanned places. Spec check 2 adds `HOME` being set (whole name; `$HOME`, `PNPM_HOME` excluded) consistently across spec, research R-01 / R-02, contract and data-model; none in the scanned places today. |
