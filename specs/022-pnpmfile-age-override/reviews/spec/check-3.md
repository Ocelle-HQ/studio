---
check: 3
verdict: clean
input_digest: sha256:2c7b2c9a24ba75c25e3337c9a6804f4a3c00ca8987d1f84def0a37c40e1848f0
---

# Spec check 3

Checked `spec.md` and `checklists/requirements.md` as amended after check 2 (`reviews/spec/check-2-fixes.md`)
against the constitution, checks 1 and 2, and the plan's contract and research where the spec defers to them.

Earlier checks: SPEC-2-01 (blocking) is resolved as the fix note says: `HOME` being set is in table R14 (line 73),
FR-003 (lines 233-234), US3 scenario 7 (lines 155-159, with `$HOME` and `PNPM_HOME` as negative cases) and SC-001
(line 276). SPEC-2-02 (operator) is answered (a) and carried into table R13 (line 72), US3 scenario 9 (lines
162-167, with the `rm` alone / `rm ... && cp ...` pair), the Edge Cases `.pnpmfile.` segment test (lines 206-208),
FR-003 (lines 229-232), SC-001 (lines 274-276), Out of scope (lines 294-296) and the Assumptions (lines 301-304).
Every new scenario is observable as hygiene output and every changed FR/SC can be shown false by a test. No
`[NEEDS CLARIFICATION]` remains. SPEC-2-04's header remark was mistaken: the branch is
`claude/op-022-pnpmfile-age-override`, as line 3 says.

FR-011 still holds: no tracked path has a `.pnpmfile.` segment, and no scanned place (`.github/workflows/*`,
`.github/actions/**`, `package.json` scripts, `.npmrc`) mentions a `.pnpmfile.` path or sets `HOME`,
`XDG_CONFIG_HOME`, `userconfig` or `globalconfig` (checked with `git ls-files` and `grep`). Every workflow job runs on
`ubuntu-24.04`, so no Windows or macOS config-directory variable is a missing R14 route for the gate.

| ID | Severity | Where | Finding | Fix |
|----|----------|-------|---------|-----|
| SPEC-3-01 | note | spec.md FR-003 (lines 231-232), table R13, US3 scenario 9 | "Except after `rm`" is defined in the spec by one example pair only. Where an `rm` argument ends, and whether `git rm .pnpmfile.cjs` or `rm -rf .pnpmfile.cjs/` count, is settled only in `contracts/hygiene-findings.md` line 29 (an argument of an `rm` command in the same segment, up to `&&`, `\|\|`, `;`, `\|` or the end of the line). The tests can follow the contract, so nothing untestable is built. | Optionally say in FR-003 "an argument of an `rm` command in the same command segment" and point to the contract. |
| SPEC-3-02 | note | spec.md lines 19-22 ("Amended", spec check 2); `approvals.md` | Repeats SPEC-2-03: the only spec-gate row binds `f071ea7`, and the text has changed twice since. The SPEC-2-02 answer (a), like the round 1 forks, is recorded as relayed by an orchestrator session with no operator id, while constitution VIII asks operator decisions to carry one. This is a matter of the record, not a requirement conflict, and the gate is where it lands. | Re-present the amended spec at the spec gate so the approval binds the current text and records the operator's id for the SPEC-2-02 and round 1 decisions. |
| SPEC-3-03 | note | spec.md Out of scope (lines 294-296) | The textual limit is stated only for a name "assembled by computed code ... in the scanned places". A literal default-pnpmfile name or hook key written by a tracked file outside the scanned places (for example a script `node tools/make-hook.mjs` whose source holds `.pnpmfile.cjs`, or a tracked patch or archive applied in a step) is also not seen. This is the same limit spec 003 has for age settings, and changing the scanned places is already out of scope, but a reader could take R13 as closing it. | Optionally widen the Out of scope line to text outside the scanned places that a scanned command runs or applies. |
