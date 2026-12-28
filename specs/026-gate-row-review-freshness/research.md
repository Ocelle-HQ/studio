# Research: Gate rows in approvals.md keep an approved review fresh

## R-1 Review-only paths after this feature

- **Decision:** review-only means `<feature>/reviews/`, `<knowledge_dir>/runs`, and gate rows appended to
  `<feature>/approvals.md` (plan D2). This supersedes the path set in mission 012's research R-5 for both
  `story_same_code` and `sameArchitectureContent`. R-5's other decision, that the landing base must be equal and not
  merely the same content, still holds.
- **Rationale:** every run records at least the feature gate after its last approved round, so with the old set
  every run's approved review goes stale in landing (op 017, mission 014). The operator answered Q1 at triage: only
  rows in `record-gate.sh`'s format.
- **Alternatives:** (a) exclude the whole file. Refused by the operator (Q1): a rewritten or deleted earlier answer
  would pass silently. (b) Move gate records under `reviews/`. That changes `record-gate.sh` and the location every
  doc and script reads, which is out of scope (spec Assumptions). (c) Make consumers ignore gate commits by
  message. Commit messages are not evidence, and that would be a consumer-specific exception (FR-006).

## R-2 HEAD cell: the repository's object format

- **Decision:** accept exactly the length `git rev-parse --show-object-format` gives in the repository of A and B:
  40 lower-case hex for `sha1`, 64 for `sha256`. Any other answer or an error: no appended row is a gate row
  (different). Operator decision (c) on PLAN-CORRECTNESS-1-004; spec Terms and FR-004 amended to say so.
- **Rationale:** `record-gate.sh` writes `git rev-parse HEAD`, whose length follows the object format (spec check
  note SPEC-1-02). Matching the format accepts every row `record-gate.sh` can write in that repository and nothing
  wider. This repository is SHA-1, so a 64-hex HEAD here is not a gate row.
- **Alternatives:** (a) 40 or 64 in every repository, the same set as `SHA_RE`: wider than what `record-gate.sh`
  writes in a given repository. (b) Exactly 40: would refuse every row in a SHA-256 repository. Both declined by
  the operator.

## R-3 Note cell and byte semantics

- **Decision:** note = `-`, or 1 to 1200 bytes with at most 200 bytes outside 0x80-0xBF, none of them `|` or a
  control byte (0x00-0x1F, 0x7F). Both sides match bytes (bash `LC_ALL=C`, node `latin1`).
- **Rationale:** `record-gate.sh:37` limits the note to 200 characters as bash counts them in the caller's locale and
  refuses `|` and LF (spec check note SPEC-1-01). A byte outside 0x80-0xBF starts a character in any locale bash
  counts in, so counting those bytes is never more than bash's count, refuses a 201-byte ASCII note as
  `record-gate.sh` does, and is computed the same way in bash and node (PLAN-FRESH-1-002). glibc's UTF-8 decoder
  counts the legacy 5- and 6-byte forms as one character, so `record-gate.sh` accepts notes of up to
  200 x 6 = 1200 bytes; that is the byte cap (PLAN-CORRECTNESS-1-003; the earlier 800 was wrong). Control bytes
  are refused by operator decision (a) on PLAN-SECURITY-1-002, and FR-004 is amended to except them: the role
  separation is procedural, so an agent could append a row, and a CR or an ESC sequence can make such a row look
  different from its bytes in rendered or terminal views of the record landing audits. Nothing in the flow writes
  them; refusing them costs at most one review round, failing closed.
- **Alternatives:** (a) 200 characters, UTF-8 validated. Bash has no portable UTF-8 validation, so the two
  implementations would diverge (FR-005). (b) A byte bound alone (800 or 1200). Accepts ASCII notes
  `record-gate.sh` refuses, against FR-004. (c) Make `record-gate.sh` refuse control bytes too. Out of scope (spec
  Assumptions); declined by the operator in favour of the comparison-side rule. (d) Accept control bytes. Declined
  by the operator.

## R-4 Byte-exact prefix in node

- **Decision:** read blobs as Buffers through a required `gitBytes` argument (plan D4), compare with
  `Buffer.compare`. The CLI passes `gitBytes(root)`; a missing reader fails closed.
- **Rationale:** the injected `git` decodes UTF-8, and invalid sequences turn into U+FFFD, so two different files
  could compare equal. Bash's `cmp` is byte-exact. Parity needs bytes on both sides. An optional reader would leave
  the CLI path failing closed while unit tests that pass it go green (PLAN-CORRECTNESS-1-002).
- **Alternatives:** an options flag on the injected `git`: changes that contract for every caller. Comparing blob
  ids of A with a hash of B's prefix: equivalent but harder to read.

## R-5 Direction of the comparison

- **Decision:** the comparison is one-way: A is the reference commit, B the commit judged against it, and gate rows
  may only be added from A to B. `units.sh:82` passes the round head as A and the `tdd-check.json` head as B; the
  other call sites already pass (reference, judged) (plan D1). Operator decision (a) on PLAN-FRESH-1-001.
- **Rationale:** landing records `feature approve` and then re-runs `tdd-check.sh N`, so `tdd-check.json`'s head
  holds the gate row and the round's head does not. With the old argument order the pair stays different and #149
  still fails landing.
- **Alternatives:** (b) `units.sh` accepts the pair when either order is the same content: a consumer-side rule
  against FR-006. (c) Accept a gate-only change in either direction: trailing gate rows could be removed without
  staleness, against US2 scenario 3. Both declined by the operator.

## R-6 Who may write approvals.md

- **Decision:** `scope-check.sh` treats `*/approvals.md` as an operator record denied to every delegated role
  (plan D10, FR-011). Operator decision (a) on PLAN-ARCHITECTURE-1-001.
- **Rationale:** after this feature a gate-shaped row no longer makes evidence stale, so a row appended by a
  delegated role (`implement` and `planner` could, before this change) would pass review freshness unseen. No role
  step writes the file legitimately: `record-gate.sh` runs from the orchestrator between delegations.
- **Alternatives:** (b) record the unenforced single-writer assumption as an accepted residual risk with a follow-up
  op. Declined by the operator.
