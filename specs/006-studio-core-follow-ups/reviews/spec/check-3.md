---
check: 3
verdict: issues
input_digest: sha256:f99e25fa9a98b090dbedbadf0d2369e7a31338052359f2aee373767df0064b14
---

# Spec check 3

Checked against `spec.md`, `checklists/requirements.md`, the constitution, triage 006, checks 1 and 2 and their
fix notes, and the code as it stands before the rename (`crates/kitty-core`, `crates/kitty-stub`; the spec uses the
post-rename names). The operator's answer to SPEC-1-04 (option a: `loopback` returns a `Result` and refuses port 0,
semver major for that item) is applied in FR-011, US5 scenario 5, the API heading and Assumptions, and is treated as
binding here.

Earlier checks: SPEC-2-01 (retry after the panic state), SPEC-2-03 (port-claim location, FR-012 and US6 scenario 6),
SPEC-2-04 (degraded hint and the panic cause in the additive list) and SPEC-2-05 (semver line in Assumptions) are
resolved as the fix note says. SPEC-2-02 is resolved for the characters `is_safe_target` checks, but the new
"one exception" wording leaves out the other targets the pass-through refuses (SPEC-3-01). No constitution conflict
found.

| ID | Severity | Where | Finding | Fix |
|----|----------|-------|---------|-----|
| SPEC-3-01 | blocking | spec.md US1 input paragraph ("The query string does not affect the result, with one exception: ..."; "a placeholder segment matches any one non-empty segment"), FR-001 (same two rules) vs FR-001 ("every target the pass-through refuses MUST classify as no match"), US1 scenario 5 | `is_safe_target` is not the pass-through's only refusal. `forward()` (`forward.rs`) then builds the request with `.uri(path_and_query)`, and an `http::Uri` parse error is returned as the same `InvalidParameter` refusal. `http` 1.5.0 (`uri/path.rs`, `build_path_map` and `build_query_map`) refuses a space, control bytes and DEL anywhere in the target; `<`, `>` and the backtick in the path; `"`, `<` and `>` in the query; and any target longer than 65534 bytes. So `/api/v1/project?x="` and `/api/v1/project?x=a b` are refused, yet the "one exception" rule says they classify as `getProject`. Likewise `/api/v1/missions/a<b` is refused, while "a placeholder segment matches any one non-empty segment" says it matches. FR-001's last sentence requires no match for all of these. A test written from the US1 paragraph and a property test written from scenario 5 must disagree, which is the same conflict as SPEC-2-02, now on a different set of characters. | Do not list the refused characters as a closed set. Either (a) state the rule as "a target the pass-through refuses, for any reason, is no match; otherwise the query string does not affect the result". Then name the URI-grammar refusals (space, control bytes, `<`, `>`, backtick in the path, `"` in the query, over-long target) next to the `#`/backslash/non-ASCII ones, and make the placeholder rule "any one non-empty segment that the pass-through accepts". Or (b) limit the classifier's input to targets that parse as an HTTP request target, and say what it returns for one that does not. |
| SPEC-3-02 | note | spec.md FR-012 ("one stable location per user"), US6 scenario 6, Independent Test | Today the claim directory is one per machine (`<tmp>/kitty-core-test-ports`, `tests/common/claims.rs`). A second user's run fails on the ownership assert rather than sharing it. With one location per user, two users' parallel runs on one machine draw from the same port range (20000..30000) with no claim between them, so they can pick the same port and one run fails on bind. The spec accepts this implicitly. Also, the claim code is used by the fake service's `host` mode as well as the tests (`#[path]` include in `src/bin/kitty-fake-service.rs`), while US6 scenario 6 speaks only of "the tests". | The plan should say whether cross-user collisions are accepted, for example as a test-only flake that `TMPDIR` can avoid, or are avoided by giving each user a different port range. It should also say that the fake service applies the same refusal rule once FR-014 moves the shared code. |

## Operator questions

None.
