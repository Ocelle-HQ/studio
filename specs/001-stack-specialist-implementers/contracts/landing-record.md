# Contract: landing record

```text
node tooling/speckit/bin/landing-record.mjs start  <feature-dir>                 # writes reviews/landing/start.sha = HEAD (once)
node tooling/speckit/bin/landing-record.mjs write  <feature-dir> --pr <number>   # after the landing fold and last merge of main
node tooling/speckit/bin/landing-record.mjs squash <feature-dir> <sha>           # after the operator squash-merged
```

`<feature-dir>` is checked against `^(specs|ops)/[0-9]{3,}-[a-z0-9-]+$` and must exist. Exit 0 ok (prints the record),
1 missing or inconsistent records (missing `base.sha` or `start.sha`, `start.sha` not an ancestor of HEAD, base
commits not in first-parent order, `squash` already set to another SHA; for `squash`, `<sha>` not
`^[0-9a-f]{40}$`, not a commit, not an ancestor of the fetched `origin/main`, or with other than one parent), 2 usage.

`FEATURE_DIR/reviews/landing.json`:

```json
{
  "feature": "specs/001-stack-specialist-implementers",
  "followed_up": [],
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
committed only after the operator answered the gate `record-gate.sh squash-record approve`, on a short branch whose
commits pass `scope-check.sh squash <base>` (allowed: `specs/*/reviews/landing.json`, `ops/*/reviews/landing.json`
and the feature's `approvals.md` row of that gate), and reaches `main` through a PR the operator merges.

The scorecard reads `phases.*.commits`, `phases.*.count`, `followed_up`, `squash` and `pr`; nothing else.
