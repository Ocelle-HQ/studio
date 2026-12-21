# Contract: landing record

```text
node tooling/speckit/bin/landing-record.mjs start  <feature-dir>                 # writes reviews/landing/start.sha = HEAD (once)
node tooling/speckit/bin/landing-record.mjs write  <feature-dir> --pr <number>   # after the landing fold and last merge of main
node tooling/speckit/bin/landing-record.mjs squash <feature-dir> <sha>           # after the operator squash-merged
```

`<feature-dir>` is checked against `^(specs|ops)/[0-9]{3,}-[a-z0-9-]+$` and must exist. Exit 0 ok (prints the record),
1 missing or inconsistent records (missing `base.sha`, `start.sha` not an ancestor of HEAD, base commits not in
first-parent order, `squash` already set to another SHA, `<sha>` not a commit), 2 usage.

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
`(Bi, B(i+1)]` for i < k, `(Bk, S]` for phase k, `(S, HEAD]` for `landing`. Every commit of `(B1, HEAD]` appears in
exactly one bucket. `followed_up` is copied from the feature's triage record (`followed_up` frontmatter).

The scorecard reads `phases.*.commits`, `phases.*.count`, `followed_up`, `squash` and `pr`; nothing else.
