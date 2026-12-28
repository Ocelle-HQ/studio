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

## R-2 HEAD cell: 40 or 64 hex

- **Decision:** accept 40 or 64 lower-case hex, the same as `SHA_RE`.
- **Rationale:** `record-gate.sh` writes `git rev-parse HEAD`. FR-004 requires accepting every row it can write,
  and in a SHA-256 repository that is 64 hex (spec check note SPEC-1-02). This repository is SHA-1, so in practice
  the rows are 40 hex.
- **Alternatives:** exactly 40, as the spec's Terms state. Narrower, but it would break FR-004 in a SHA-256
  repository. The squad can choose this, and the plan then follows the Terms.

## R-3 Note cell and byte semantics

- **Decision:** note = 1 to 800 bytes, none of them `|`, LF or NUL. Both sides match bytes (bash `LC_ALL=C`, node
  `latin1`).
- **Rationale:** `record-gate.sh` limits the note to 200 characters as bash counts them in the caller's locale, and
  does not refuse CR or other control bytes (spec check note SPEC-1-01). Counting characters would make bash and
  node disagree on multibyte or invalid input. A byte bound of 800 (200 four-byte characters) accepts everything
  `record-gate.sh` can write and is counted identically on both sides.
- **Alternatives:** (a) 200 characters, UTF-8 validated. Bash has no portable UTF-8 validation, so the two
  implementations would diverge (FR-005). (b) Tighten `record-gate.sh` to refuse control bytes. Out of scope (spec
  Assumptions), and not needed for safety: the note is free text the operator writes.

## R-4 Byte-exact prefix in node

- **Decision:** read blobs as Buffers (no `encoding`), compare with `Buffer.compare`.
- **Rationale:** the injected `git` decodes UTF-8, and invalid sequences turn into U+FFFD, so two different files
  could compare equal. Bash's `cmp` is byte-exact. Parity needs bytes on both sides.
- **Alternatives:** compare blob ids of A with a hash of B's prefix. That is equivalent but harder to read.
