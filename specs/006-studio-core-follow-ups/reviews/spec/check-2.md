---
check: 2
verdict: issues
input_digest: sha256:9aa7237b25b493ffdc4a029fb46ef25652696f0d9f5e6be288d61e714cd6ddeb
---

# Spec check 2

Checked against `spec.md`, `checklists/requirements.md`, the constitution, triage 006, check 1 and its fix note,
and the code as it stands before the rename (`crates/kitty-core`, `crates/kitty-stub`; the spec uses the
post-rename names). The operator's answer to SPEC-1-04 (option a: `loopback` returns a `Result` and refuses port 0,
semver major for that item) is applied in FR-011, US5 scenario 5, the API heading and Assumptions; it is treated as
binding here.

Earlier checks: SPEC-1-01, -02, -03, -05 and -06 are resolved as the fix note says; SPEC-1-04 is answered and
applied; notes SPEC-1-09 to -14 are applied; SPEC-1-07, -08 and the blocking-work half of -10 are left to the plan,
as the fix note records. Two of the fixes introduced the conflicts in SPEC-2-01 and SPEC-2-02. No constitution
conflict found.

| ID | Severity | Where | Finding | Fix |
|----|----------|-------|---------|-----|
| SPEC-2-01 | blocking | spec.md FR-006 (second sentence), US5 scenario 7, Edge Cases (retry bullet) vs US2 scenario 2, FR-005 | FR-006 says a retry sent after the stopped state was published "MUST always be honoured: exactly one discovery follows it", and US5 scenario 7 says so for any stopped state the host observed. US2 scenario 2 says that after the terminal stopped state of a supervisor panic a retry "changes nothing (the state stays stopped and no discovery runs)". The panic state is a stopped state (FR-005 "terminal stopped state"; the facade's `retry()` forwards whenever the state is `Stopped`), so a test of FR-006 run after a panic must fail one of the two. | Exempt the terminal state from FR-006 and US5 scenario 7, e.g. "a retry sent after a non-terminal stopped state was published is always honoured; after the terminal state of a supervisor panic it changes nothing (US2)". |
| SPEC-2-02 | blocking | spec.md US1 input paragraph ("The query string never affects the result"), FR-001 ("the query string does not affect the result") vs FR-001 last sentence, US1 scenario 5, Edge Cases (`#` / non-ASCII bullet) | The pass-through refuses a `#`, a backslash or a non-ASCII byte anywhere in the target, the query string included (`is_safe_target` in `forward.rs` checks those on the whole target and the other rules on the path only). FR-001 requires every refused target to classify as no match, so `/api/v1/project?x=\` or `/api/v1/project?x=é` must be no match, while "the query string never affects the result" says each classifies as `getProject`. The edge-case bullet for `#` and non-ASCII does not say where in the target it applies, and literal backslash in the query is not listed at all. | State the exception: the query string does not affect the result, except that a `#`, a backslash or a non-ASCII byte anywhere in the target makes it no match (the pass-through's whole-target rules); list the literal backslash in the edge cases with its position. |
| SPEC-2-03 | blocking | spec.md FR-012, US6 scenario 1, US6 "Why this priority" and Independent Test | The tests use two kinds of temp directory: the per-test `TempDir` (`tests/common/mod.rs`, name from label, pid and a counter, created with `create_dir_all`) and the port-claim directory `<tmp>/kitty-core-test-ports` (`tests/common/claims.rs`, also used by the fake service through `#[path]`), which is shared on purpose by every test process on the machine so that parallel runs do not claim the same port. The claim directory has a predictable name and is reused when it exists, which is the shared-`/tmp` risk the story names, but FR-012's remedy (fresh, unpredictable name, fail on an existing directory) would give each process its own claim directory and break the cross-process port claims that the Independent Test ("run the tests twice in parallel") relies on. The spec does not say whether FR-012 covers the claim directory, so the plan can either break parallel runs or leave the named risk in place. | Say whether the port-claim directory is in scope. If it is, give it its own requirement that keeps one shared location per user (e.g. owner-only permissions, refused when it is not owned by the current user or is group- or world-writable, or a per-user location) and a scenario for it; if not, say it is out of scope and why. |
| SPEC-2-04 | note | spec.md US2 scenario 1 ("the cause says the supervisor panicked"), FR-005 ("naming the panic"), Assumptions (additive list) | There is no field for this cause today: `DegradedReason` is `None`, `ServiceMissing` or `ContractMismatch`, and `MissingReason` is `NotFound`, `CannotExecute`, `Crashing`. Naming the panic needs a new variant (additive, both enums are `#[non_exhaustive]`) or a `detail` text, and the Assumptions do not list it among the additive items. `connection_state_hint` (`status.rs`) maps a `Stopped` with an unknown reason to `None`, so a host using it would show nothing after a panic, which is the opposite of the story's intent. | The plan should name the field that carries the cause, list it with the additive API, and state the connection-state hint for the terminal state (e.g. `degraded: service-missing`). |
| SPEC-2-05 | note | triage/006-studio-core-follow-ups.md frontmatter `semver: minor` vs spec.md FR-011, Assumptions | The operator's answer to SPEC-1-04 makes FR-011 semver-major; the approved triage record still says `semver: minor`. The spec records the decision, so planning is not affected, but the two records disagree. | Record the change where the flow expects it (the plan's semver line and the PR), or have the operator amend the triage record; the spec need not change. |

## Operator questions

None.
