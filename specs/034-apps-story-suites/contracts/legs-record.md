# Contract: the leg opt-in record

**File**: `<feature-dir>/reviews/phase-N/legs.json`

```json
{"legs": ["e2e-faults", "studio-desktop"]}
```

- `legs`: a sorted, duplicate-free subset of `["e2e-faults", "studio-desktop"]`. Any other key or value: the record
  is invalid; `legs.sh`, `red.sh` and `tdd-check.sh` refuse it (exit 2 / status `unavailable`).
- No file: no legs.

**Source**: the phase's section of `<feature-dir>/tasks.md` (operator-approved at the tasks gate) holds at most one line

```text
**Legs**: studio-desktop, e2e-faults
```

in any order; no line means no legs. A second line, an unknown leg or any other text after `**Legs**:` is malformed.

**Writer**: `.specify/extensions/story/scripts/legs.sh <N>` (command `story-legs`), run by the orchestrator after
`route.sh` and before the phase's first red commit (the `legs` step of the `studio-story` workflow, and the step after
`route.sh` in ocelle-run). It reads the line from HEAD's `tasks.md` (exit 2 when malformed), writes the sorted record
and commits it alone, signed off, `chore(phase-N): leg opt-in record`; with no line it records `{"legs": []}`. HEAD,
not the working tree, decides whether a commit is needed (as `route.sh`). Prints the record. It takes no leg
arguments.

**Readers**:

- `red.sh N`: the record in the red commit's tree.
- `tdd-check.sh N`: the record in HEAD, applied to every run it makes (red commits, base, scaffold, HEAD). A recorded
  red commit whose tree holds a different record or none is listed in `tdd-check.json` `legs_differ_at`, as
  information; it never changes the status.
- Both export `STORY_TEST_LEGS` to every run; the run result records `legs`.

**Scope**: `scope-check.sh` defines `legs_record="*/reviews/phase-*/legs.json"` and puts it in `anchors` (denied to
the review role) and in the implement role's denied list (as `route_record`); `scope-check.test.mjs` pins both roles.

**Quotable wording** (header and `docs/development-workflow.md`, for 016 T031): "A phase opts in to the
`studio-desktop` and `e2e-faults` legs with a `**Legs**: studio-desktop[, e2e-faults]` line in its `tasks.md`
section; the orchestrator's `legs.sh N` records it as `reviews/phase-N/legs.json` before the red commit, and the
record applies to `red.sh` and every `tdd-check` run of the phase."
