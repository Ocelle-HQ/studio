---
check: 1
verdict: clean
input_digest: sha256:bd9d8fadf884ba79abf473b106cc75460e469fd4643c2af55b905303530b86c0
---

# Spec check 1

Read: `spec.md`, `checklists/requirements.md`, `.specify/memory/constitution.md`, the triage record
`triage/026-gate-row-review-freshness.md`, and, to check the spec's claims, `tooling/speckit/bin/record-gate.sh`,
`story_same_code` in both copies of `common.sh`, and `sameArchitectureContent` in `architecture-evidence.mjs`. There
was no earlier check. The Terms match what `record-gate.sh` writes (time format, `human:<operator>` with
`^[A-Za-z0-9._-]{1,64}$`, gate of at most 40 characters, choice of at most 24, note of at most 200 characters with
no `|`, `-` when empty, one row per line ending in a newline, header written when the file is first created). The
consumers in FR-006 match the callers (`units.sh:82`, `verdict.sh:40,58`, the architecture receipt checks). Every
story has a priority, an independent test and Given/When/Then scenarios whose result you can see (the comparison's
answer, the exit code of `units.sh`). Every FR maps to a story or SC. No constitution conflict was found: the work is
flow tooling only, nothing changes at a unit boundary, it is test-first (FR-009), and it is limited to what the
operator approved (Q1/Q2, Assumptions).

| ID | Severity | Where | Finding | Fix |
|----|----------|-------|---------|-----|
| SPEC-1-01 | note | spec.md Terms "Gate row" (note), FR-004, FR-005 | The note cell's limits are not fully pinned down. `record-gate.sh` rejects only `\|`, `\n` and more than 200 by `${#note}`, which counts bytes or characters depending on the locale. It accepts CR, tab and other control characters. The edge case "Windows line endings ... not a gate row" and FR-004 ("a row `record-gate.sh` can write MUST be accepted") both apply to a note with a CR in it. Bash and node may also count length differently, which affects FR-005 parity. | In the plan, set the note's allowed characters and how its length is counted (bytes or characters), use the same rule in both implementations, and add a parity fixture for a note at the limit and one with a CR. |
| SPEC-1-02 | note | spec.md Terms "Gate row" (HEAD) vs FR-004 | Terms require a 40-character hex HEAD. `record-gate.sh` writes `git rev-parse HEAD`, which is 64 characters in a SHA-256 repository, and `architecture-evidence.mjs` `SHA_RE` already accepts both lengths. With SHA-1, as here, there is no conflict. | Keep 40 characters (narrower, which Q1 allows) and state in the plan that SHA-256 repositories are out of scope. Or allow 40 or 64, as `SHA_RE` does. |
| SPEC-1-03 | note | spec.md Terms "Gate-only change", FR-002 | "Gate-only change" is defined only by the file's bytes. It does not say whether `approvals.md` must stay a regular file with the same mode, so a mode change (or a change to a symlink or other type) plus appended rows is unclassified. Story 2 says anything else is stale. | Add to the definition that `approvals.md` is a regular, non-executable file with the same mode at both commits. Otherwise the change is stale. Add a fixture. |
| SPEC-1-04 | note | spec.md FR-010 | "Wherever research R-5's rule is relied on" is open-ended. It does not say whether `specs/012-port-architect-andy/research.md` is edited or the divergence is recorded elsewhere, which the triage leaves open ("Update R-5 or record where the rule now lives"). | In the plan, name the files whose documentation changes and say how R-5 is handled. |
| SPEC-1-05 | note | spec.md Background, Q1/Q2 table | The operator's answers to Q1 and Q2 were relayed by an orchestrator session. They are not recorded with the operator's id (constitution VIII). The operator's `spec` gate row will cover them once recorded. | At the spec gate, make sure the operator approves the spec with Q1/Q2 as written, so the gate row carries the id. No change to the spec. |
