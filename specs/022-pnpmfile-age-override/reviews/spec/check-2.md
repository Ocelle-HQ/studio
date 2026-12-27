---
check: 2
verdict: issues
input_digest: sha256:23f8a83d8d3d6d19b3c66272c02932fd402872d9f7b437561d0b151fb53d00ad
---

# Spec check 2

Checked `spec.md` as amended by plan squad round 1 (diff against `f071ea7`, the commit check 1 and the spec gate
judged) and `checklists/requirements.md` against the constitution, check 1, and the bundled pnpm 11.18.0. Check 1
had no blocking finding, so nothing earlier is owed. The amendment is coherent: R13, R14 and R2's Node-resolution
forms are carried into the table, US1/US3/US4 scenarios, FR-001/003/006/009/010/013, SC-001 and the Assumptions;
every new scenario is observable as hygiene output and every new FR/SC can be shown false by a test. No
`[NEEDS CLARIFICATION]` remains. Today's scanned places hold no `HOME` assignment and no tracked path has a
`.pnpmfile.` segment (checked with `git ls-files` and `grep`), so the fixes below keep FR-011.

Probe (2026-12-27, pnpm 11.18.0, a scratch project outside the repository, a hook that writes a marker file when
loaded, `pnpm run x`, `XDG_CONFIG_HOME` and `NPM_CONFIG_USERCONFIG` unset): `HOME=<dir>` with `<dir>/.config/pnpm/rc`
holding `pnpmfile=<hook>` loaded the hook; `HOME=<dir>` with `<dir>/.npmrc` holding `pnpmfile=<hook>` loaded it; the
control (`HOME` at an empty directory) did not; `cp <hook> .pnpmfile.cjs` before `pnpm run x` loaded it.

| ID | Severity | Where | Finding | Fix |
|----|----------|-------|---------|-----|
| SPEC-2-01 | blocking | spec.md table R14 (line 68), FR-003 (lines 215-217), US3 scenario 7, SC-001 | R14 refuses config-location settings and names `XDG_CONFIG_HOME`, but not `HOME`, which locates the same files: with `XDG_CONFIG_HOME` unset pnpm reads `$HOME/.config/pnpm/rc` (and `$HOME/.npmrc`). The probe above loaded a hook through `HOME` pointing at a directory whose `rc` the rule never scans (it scans only files named `.npmrc`). A workflow `env: HOME: tools/home` plus a tracked `tools/home/.config/pnpm/rc` therefore bypasses both this rule and spec 003's age check, the exact class the operator chose to close with fork (a) on PLAN-SECURITY-1-002. Planning on R14 as written builds a gate with a known bypass. | Add `HOME` being set (same form as `XDG_CONFIG_HOME`: followed by `=` or `:`, or after `export`; not a read such as `$HOME`) to R14, FR-003, US3 scenario 7 and the research/contract tokens; record the probe row in research R-01. |
| SPEC-2-02 | operator | spec.md table R13 (line 67), Out of scope (lines 275-276); plan research R-02 | R13 refuses a run-time write of the workspace hook keys, but nothing refuses a run-time write of a default pnpmfile: a script or workflow step `cp tools/hook.js .pnpmfile.cjs` (or `mv`, a redirect, `tee`) followed by any `pnpm` command loads the hook (probe above). `tools/hook.js` is not a `.pnpmfile.` path (FR-001), and the plan's R-02 deliberately treats file-name mentions such as `rm -f .pnpmfile.cjs` as harmless, so this text is never a finding. The Out of scope line covers only names assembled by computed code; this name is literal. Refusing it trades against false positives on clean-up scripts, as the `XDG_CONFIG_HOME` fork did, so it is the operator's call. | (a) Refuse, in the FR-003 places, a `.pnpmfile.` path that is the target of a write (`cp`/`mv`/`ln`/`install` destination, `>`/`>>`/`tee`), or any mention except after `rm`; add it to R13, FR-003, a US3 scenario and SC-001. (b) Record run-time creation of a default pnpmfile in Out of scope next to the computed-name limit, with a follow-up issue. |
| SPEC-2-03 | note | spec.md line 13-17 ("Amended"); `approvals.md` | The spec changed after its gate approval (`approvals.md` row at `f071ea7`), and the amendment records the round 1 fork decisions as "relayed by orchestrator" with no operator id, while constitution VIII asks operator decisions to carry one (as SPEC-1-05 noted for D1/D2). | Re-present the amended spec at the spec gate so the approval binds the current text, and record the fork decisions with the operator's id there. |
| SPEC-2-04 | note | spec.md Edge Cases line 191; line 3 | Check 1 notes SPEC-1-01 (the spelling edge case still reads as covering workspace keys; settled only in research R-03) and SPEC-1-06 (`Feature Branch` header says `claude/op-022-pnpmfile-age-override`) remain in the spec text. Neither was blocking. | Optionally scope the edge case to scanned text (FR-003) and correct the header in the next spec edit. |
