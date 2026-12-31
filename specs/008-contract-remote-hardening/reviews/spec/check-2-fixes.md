# Spec check 2: fixes

Operator answers (operator id MOES-Media, relayed by orchestrator session session_01PdRUzLLMTUsYhrGHpfXHck on
2026-12-21), quoted:

- C4 / SPEC-2-01 (a), "Local core checkout (Recommended)": a `--from-repo` re-pin also takes `--core-from-repo <dir>
  --core-sha <sha>` and compares the lane weights there. Without them it refuses. It never reaches the network.
- C5 / SPEC-2-02 (a), "Yes, any newer stable (Recommended)": exit 5 fires when any stable `service-v*` release newer
  than the rc pin exists, not only when the newest tag is stable. Make FR-007, User Story 3 and its scenarios
  consistent with this.

Orchestrator interpretation (not an operator answer): for C3, contract:update refuses on a lane-weight mismatch with
its existing exit 2 and writes no files at all. This is already in the spec (User Story 2 scenario 5, FR-004) and was
left as it is.

| ID | Resolution | Where |
|----|------------|-------|
| SPEC-2-01 | answered: option (a); the `[NEEDS CLARIFICATION]` marker is replaced by the choice. A `--from-repo` re-pin takes `--core-from-repo <dir> --core-sha <sha>`, records that sha and compares the lane weights in that local checkout; without them it refuses with update's existing fail-closed exit 2 (the exit every update argument error already gets) and writes nothing; no network access | Edge Cases, `--from-repo` bullet; FR-004; User Story 2 scenarios 6 and 7 |
| SPEC-2-02 | answered: option (a); exit 5 fires for any stable `service-v*` release newer than the rc pin, newest release tag or not; FR-007 notes that today's newest-tag-only cue changes; scenario added for pin `service-v0.1.0-rc.5`, stable `service-v0.1.0`, newest tag `service-v0.2.0-rc.1` | User Story 3 intro, scenarios 1, 4 and 6; FR-007; SC-003 |
| SPEC-2-03 | not addressed: the SPEC-2-01 answer settles how update obtains and checks the core commit for a `--from-repo` (`branch`) pin, but not whether verify-remote checks the recorded core commit of a `branch` pin (today it does not verify a `branch` pin remotely). As the Fix column says, the plan states verify-remote's behaviour for a `branch` pin; if that is a product choice rather than a consequence of FR-005, the plan raises it as an operator question | none |
| SPEC-2-04 | fixed: "changing the contract source or pin" reworded to "changing the contract source or the pinned contract sha" | Assumptions, last bullet |
| SPEC-2-05 | not addressed: the names of the PIN.json field, the network-path explicit core-commit option and verify-remote's exit code stay with the plan (the operator named only the `--from-repo` options) | none |
| SPEC-2-06 | no change needed | none |

`checklists/requirements.md` does not exist for this feature, so there was no checklist to update. No
`[NEEDS CLARIFICATION]` marker remains in the spec.
