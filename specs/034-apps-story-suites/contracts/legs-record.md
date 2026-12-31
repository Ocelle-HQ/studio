# Contract: the leg opt-in record

**File**: `<feature-dir>/reviews/phase-N/legs.json`

```json
{"legs": ["e2e-faults", "studio-desktop"]}
```

- `legs`: a sorted, duplicate-free subset of `["e2e-faults", "studio-desktop"]`. Any other key or value: the record
  is invalid; `legs.sh`, `red.sh` and `tdd-check.sh` refuse it (exit 2 / status `unavailable`).
- No file: no legs.

**Writer**: `.specify/extensions/story/scripts/legs.sh <N> [<leg>...]`, run by the orchestrator after `route.sh` and
before the phase's first red commit. It writes the file and commits it alone, signed off,
`chore(phase-N): leg opt-in record`; with no legs it records `{"legs": []}`. HEAD, not the working tree, decides
whether a commit is needed (as `route.sh`). Prints the record.

**Readers**:

- `red.sh N`: the record in the red commit's tree.
- `tdd-check.sh N`: the record in HEAD; every recorded red commit's tree must hold the same record, else the problem
  `leg opt-in record differs at red commit <sha>` (status `fail`).
- Both export `STORY_TEST_LEGS` to every run; the run result records `legs`.

**Scope**: `scope-check.sh` treats `*/reviews/phase-*/legs.json` as an anchor no delegated role writes.

**Quotable wording** (header and `docs/development-workflow.md`, for 016 T031): "A phase opts in to the
`studio-desktop` and `e2e-faults` legs with `legs.sh N studio-desktop [e2e-faults]` before its red commit; the record
`reviews/phase-N/legs.json` applies to `red.sh` and every `tdd-check` run of the phase."
