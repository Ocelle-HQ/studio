---
check: 1
verdict: clean
input_digest: sha256:1096703195ca945c559647c2f31ce5a32dc5f205b9407245807b88bfd5e72b18
---

# Spec check 1

Checked `spec.md` and `checklists/requirements.md` against the constitution, triage 022 (approved), spec 003 FR-017,
the current rule (`scripts/check-hygiene.mjs` `securityAgeExceptionFindings`, `scripts/supply-chain/workspace.mjs`
`checkAgeOverrides`) and the bundled pnpm 11.18.0 config reader. No earlier check exists. No `[NEEDS CLARIFICATION]`
remains; every story has a priority, an independent test and Given/When/Then scenarios observable as hygiene output;
every FR and SC can be shown false by a test. The UI view-state edge cases do not apply (no screen, host or contract
is touched). Facts confirmed: `packageManager` is `pnpm@11.18.0`; no pnpmfile, nested `pnpm-workspace.yaml` or
`configDependencies` is tracked today (FR-011 holds); the scanned places in FR-003 match the current `scanned`
filter; D1 is option (a) of the triage's open question, so the spec does not contradict the approved triage.

| ID | Severity | Where | Finding | Fix |
|----|----------|-------|---------|-----|
| SPEC-1-01 | note | spec.md Edge Cases (line 167) vs FR-002 | The edge case "Upper case, `-` / `_` / `.` separators ... all count" can be read as applying to the `pnpm-workspace.yaml` keys of FR-002 too. pnpm 11.18.0 ignores non-camelCase workspace keys (`addSettingsFromWorkspaceManifestToConfig` skips any key failing `isCamelCase`), so refusing `global-pnpmfile:` there would be a false positive, while FR-002 names only the exact keys. | Say the edge case applies to the FR-003 routes; FR-002 matches the exact camelCase keys (the plan's research can cite the reader). |
| SPEC-1-02 | note | spec.md FR-003, US3 | FR-003 lists forms (flag, `pnpm config set` argument, env var, `.npmrc` key) but also "the config keys in any spelling", and the current `AGE_SETTING` scan is a bare-word match on code lines. It is not stated whether a bare mention of `pnpmfile` in a scanned place (for example a script `rm -f .pnpmfile.cjs`) is a finding. Fail-closed reading is plausible but unstated. | State whether any non-comment mention of a `pnpmfile` / `global-pnpmfile` spelling (other than `ignore-pnpmfile`) fails, or only the listed forms; add one scenario for it. |
| SPEC-1-03 | note | spec.md Edge Cases (lines 163-166), FR-002 | The "is not YAML" finding exists only for the root `pnpm-workspace.yaml`; behaviour for a tracked nested `pnpm-workspace.yaml` that does not parse is unspecified (finding, skip, or crash). | State the outcome for an unparseable nested workspace file (for example an "age override" finding as for the root). |
| SPEC-1-04 | note | spec.md SC-004 | "No more than one hygiene run per new plant" follows from the one-run-per-plant model and is not tied to the proof budget the triage raises (proof leg 144 s against a 10-minute budget). | Optionally state the budget the proof leg must stay within after the new plants. |
| SPEC-1-05 | note | spec.md "Operator decision" (line 33) | D1 and D2 are recorded as relayed by an orchestrator session, without the operator's id that constitution VIII asks operator decisions to carry (the triage records `decided_by`). | Record the operator's id with D1/D2 where the flow records operator decisions (for example at spec approval). |
| SPEC-1-06 | note | spec.md line 3 | `Feature Branch` says `claude/op-022-pnpmfile-age-override`; the feature runs on `022-pnpmfile-age-override`. | Correct the header. |
