# Contract: routing configuration

File: `tooling/speckit/governance/routing.json`. Read only by `route-implementer.mjs` and `sync-check.mjs` (check 10
takes the implementer set from it). Never read by `review-plan.mjs` (lenses do not depend on routing, FR-013).

```json
{
  "default": "implementer-ivan",
  "implementers": ["implementer-ivan", "rust-randy"],
  "root_files": ["Cargo.lock", "Cargo.toml", "package.json", "pnpm-lock.yaml", "rust-toolchain.toml"],
  "specialists": [
    {
      "profile": "rust-randy",
      "patterns": ["crates/**", "apps/desktop/src-tauri/**", "apps/dashboard/server/**", "Cargo.toml", "Cargo.lock", "rust-toolchain.toml"]
    }
  ]
}
```

Validity (any failure: the router exits 1, prints no profile and names the problem):

1. The file exists and parses as JSON.
2. `default` is a string in `implementers`.
3. Every member of `implementers` is in {implementer-ivan, rust-randy, lit-lilly, svelte-sven}; no duplicates.
4. Every `specialists[].profile` is in `implementers`, is not `default`, and appears once.
5. Every `patterns` array is non-empty and holds non-empty strings without `..` segments or a leading `/`.

Adding `lit-lilly` later: add it to `implementers`, add `{ "profile": "lit-lilly", "patterns":
["packages/mission-ui/**"] }`, and add `.claude/agents/lit-lilly.md`, all in one change; `svelte-sven` likewise with
`packages/mission-shell/**`.
