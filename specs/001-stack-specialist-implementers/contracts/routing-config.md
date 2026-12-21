# Contract: routing configuration

File: `tooling/speckit/governance/routing.json`. Read only by `route-implementer.mjs` and `sync-check.mjs` (check 10
takes the configured implementers and specialists from it). Never read by `review-plan.mjs` (lenses do not depend on
routing, FR-013).

```json
{
  "default": "implementer-ivan",
  "implementers": ["implementer-ivan", "rust-randy"],
  "specialists": [
    {
      "profile": "rust-randy",
      "patterns": ["crates/**", "apps/desktop/src-tauri/**", "apps/dashboard/server/**", "Cargo.toml", "Cargo.lock", "rust-toolchain.toml"]
    }
  ]
}
```

Validity (any failure: the router exits 1, prints no profile and names the problem; each rule has a refusal fixture):

1. The file exists and parses as a JSON object.
2. `default` is the string `implementer-ivan` and is in `implementers`.
3. `implementers` is an array; every member is in {implementer-ivan, rust-randy, lit-lilly, svelte-sven}; no
   duplicates.
4. `specialists` is an array of objects.
5. Every `specialists[].profile` is in `implementers`, is not `default`, and appears once.
6. Every `patterns` is a non-empty array of non-empty strings without `..` segments or a leading `/`.
7. No other top-level key.

## Root files

File: `tooling/speckit/governance/root-files.json`, read only through `tooling/speckit/bin/lib/phase-paths.mjs` by
`route-implementer.mjs` and `review-plan.mjs`. It holds no specialist entry.

```json
{ "root_files": ["Cargo.lock", "Cargo.toml", "package.json", "pnpm-lock.yaml", "rust-toolchain.toml"] }
```

Validity (any failure: the reading script exits 1 and names the problem): the file exists and parses; `root_files`
is an array of non-empty strings without `/`; it includes the five names above.

## Adding a specialist later

Adding `lit-lilly`: add it to `implementers`, add `{ "profile": "lit-lilly", "patterns": ["packages/mission-ui/**"] }`,
and add `.claude/agents/lit-lilly.md`, all in one change (F-2); sync-check check 10 fails when the file and the
entries do not land together. `svelte-sven` likewise with `packages/mission-shell/**`. The `lit` and `svelte` lenses
and areas in `classes.json` are already in place and do not change.
