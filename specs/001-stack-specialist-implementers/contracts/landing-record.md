# Contract: landing record

```text
node tooling/speckit/bin/landing-record.mjs start  <feature-dir>                 # writes reviews/landing/start.sha = HEAD (once)
node tooling/speckit/bin/landing-record.mjs write  <feature-dir> --pr <number>   # after the landing fold and last merge of main
node tooling/speckit/bin/landing-record.mjs squash <feature-dir> <sha> <head>    # after the operator squash-merged
```

`<feature-dir>` is checked against `^(specs|ops)/[0-9]{3,}-[a-z0-9-]+$` and must exist. Exit 0 ok (prints the record),
1 missing or inconsistent records (missing `base.sha` or `start.sha`, `start.sha` not an ancestor of HEAD, base
commits not in first-parent order, `squash` or `head` already set to another SHA; for `squash`, `<sha>` not
`^[0-9a-f]{40}$`, not a commit, not an ancestor of the fetched `origin/main`, or with other than one parent, and
`<head>` not `^[0-9a-f]{40}$` or not a commit, or `git merge-tree --write-tree <sha>^ <head>` failing with a
conflict or writing a tree other than `<sha>`'s tree), 2 usage. `<head>` is the PR's merged head (the final
candidate CI ran on, after `write`, the summary, `docs(landing)` and `docs(retro)` commits). The squash commit is
that head merged onto `<sha>^`, the `main` of merge time, so its tree equals the head's tree only when `main` did not
move after the branch's last merge of `main`; the merge-tree check accepts both cases and refuses a head unrelated
to the squash content (PLAN-FRESH-2-006; PLAN-FRESH-3-001, option a). `/ocelle-land` § 5 makes the same check and
stops and reports to the operator when it fails; neither SHA is recorded then.

`FEATURE_DIR/reviews/landing.json`:

```json
{
  "feature": "specs/001-stack-specialist-implementers",
  "followed_up": [],
  "head": null,
  "landing": { "commits": ["<sha>"], "count": 1 },
  "phases": {
    "1": { "commits": ["<sha>", "<sha>"], "count": 2 },
    "2": { "commits": ["<sha>"], "count": 1 }
  },
  "pr": 0,
  "squash": null
}
```

Range rule (research R8): with phase bases B1..Bk and S = `start.sha`, first-parent non-merge commits of
`(Bi, B(i+1)]` for i < k (B(i+1) is the last commit of phase i), `(Bk, S]` for phase k, `(S, HEAD]` for `landing`.
Every first-parent non-merge commit of `(B1, HEAD]` appears in exactly one bucket; merge commits (for example the
merge of `origin/main` in `/ocelle-land` step 7) and commits reached only through a merge are in none.
`followed_up` is copied from the feature's triage record (`followed_up` frontmatter).

History folds: `fold-history.sh` keeps the commit named by `reviews/landing/start.sha` and remaps the file in its
remap commit, like `base.sha`, so `write` after the landing fold finds S on the folded history.

Custody: `start.sha` and `landing.json` are written by the orchestrator in `/ocelle-land`; `scope-check.sh` denies
`*/reviews/landing.json` (and, as today, `*/reviews/landing/*`) to the implement role. The `squash` update is
committed only after the operator answered the gate, on a short branch cut from the fetched `origin/main` (that
commit is `<base>`). Gate row (gate rows rule, spec § Words): with `SPECIFY_FEATURE_DIRECTORY` set to the landed
feature, `record-gate.sh squash-record approve` appends the row to the landed feature's `approvals.md` as the
branch's first commit, because the landed feature's own branch is already merged; the `squash` update follows. The
branch's commits pass `scope-check.sh squash <base>`, which resolves the feature as `record-gate.sh` does and allows
exactly `<feature>/reviews/landing.json` and `<feature>/approvals.md` (another feature's landing record or
`approvals.md` is outside). The branch reaches `main` through a PR the operator merges.

The scorecard reads `phases.*.commits`, `phases.*.count`, `landing.commits`, `followed_up`, `squash`, `head` and
`pr`; nothing else. Refresh queries `head` with the recorded commits; CI events on `head` or on a landing-bucket
commit belong to no phase and count in the feature's "unattributed" row (FR-029).
