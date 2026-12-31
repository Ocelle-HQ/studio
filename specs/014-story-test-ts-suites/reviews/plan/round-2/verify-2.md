---
verify: 2
input_digest: sha256:a8ff8021d41503ed6d1ddfe622c38220250476b12e9b98e78c6b64d30054440f
---

# Squad round 2: verify 2

Re-verified after commit 7fb8041 (operator option b on analysis I7). It changed spec.md (Status Approved; SC-003 and
SC-004 name `reviews/phase-N/measurements.md`), plan.md and research.md: the phase 1, 4 and 5 verifications are now
recorded under "R-02", "R-09" and "R-12" in `reviews/phase-N/measurements.md`, not in plan.md or research.md. None of
the mechanisms below changed.

| ID | Status | Reason |
|----|--------|--------|
| PLAN-FRESH-2-001 | resolved | spec.md FR-018 condition 2 still applies the TypeScript candidate list to vitest and svelte-check, and condition 1 makes the vitest importer worktree-relative. plan.md D14 "vitest source of the records" keeps the probed form `Cannot find module '<spec>' imported from <importer>` (absolute, unquoted importer). No artifact uses the quoted form. data-model.md and exit-mapping.md carry `candidates[]`. The accepted fixture is extensionless (`../../src/core/new` added as `src/core/new.ts`), and the refused case with no candidate at HEAD is still there. 7fb8041 only changed where phase 5 records the other forms it checks ("R-12" in `reviews/phase-5/measurements.md`). |
| PLAN-FRESH-2-002 | resolved | plan.md D14 "Unhandled errors" still records `logic.unhandled[]` from a source other than the JSON report, and any entry makes `logic` 2. D14 rule condition 1 (plan.md:587), FR-018 condition 4, data-model.md, story-suites.md and the exit-mapping.md refused row all refuse when it is non-empty. The fixture (accepted import error next to an unhandled rejection stays 2) is unchanged. Phase 5 still verifies the source and records it under "R-12", now in `reviews/phase-5/measurements.md`, as the finding's remedy asks. The Project Structure entry `story-vitest-reporter.mjs` still refers to "R-12" as that record, so it stays consistent. |
| PLAN-FRESH-2-003 | resolved | data-model.md still has `mission-shell: {exit, tools: {svelte_check: {exit, files}, logic: {exit, unhandled[], files}}}`. D14 condition 3 keeps the svelte-check definition of "file red on the scaffold": the suite gives 1, and the file has a failed vitest assertion or a test-located non-unresolved diagnostic. Condition 4 and `countBase` judge each tool separately. The accepted fixture for a `logic` file that is red only at runtime is still there. 7fb8041 does not touch any of this. |
| PLAN-FRESH-2-004 | resolved | Judged against option b. FR-016 condition 3 and D12 condition 3 are unchanged. Both require the cargo suite's own scaffold exit 1 and every counted base error's target in `failed_binaries[]`, using `--no-fail-fast` (plan.md:414-423, 461). The refused fixtures are unchanged too: Rust green next to a red Node test, and only a non-overlaid binary failing. 7fb8041 only moves the record of phase 4's `Running` attribution check to "R-09" in `reviews/phase-4/measurements.md`. The round 1 residual wording note ("assertion red (exit 1)" in summaries that defer to FR-016) still applies and is not a contradiction. |
| PLAN-FRESH-2-005 | resolved | Judged against option b (operator scope amendment 5). The FR-016 added-crate paragraph, US5-11/12, D12 "Tests of a crate the phase adds" (`orphan_tests[]`, exit 2 naming the file), rule condition 5 (`added.packages`, test binary failing on the scaffold) and the fixtures are unchanged. 7fb8041 changes only where phase 4 records the `required-features` check ("R-09" in `reviews/phase-4/measurements.md`, plan.md:513, research.md). The fallback "proved by the pure `compileRed` test alone and that file says so" still says the same thing. |
| PLAN-FRESH-2-006 | resolved | spec.md FR-018 condition 2 (spec.md:512) still reads "(condition 3 then requires it in the scaffold too, since the file must give exit 1 there)", and plan.md D14 condition 2 agrees. The false invariant does not reappear. |
