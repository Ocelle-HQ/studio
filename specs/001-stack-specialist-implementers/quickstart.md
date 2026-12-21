# Quickstart: validating stack-specialist routing

Run from the repository root. No network unless stated.

## 1. Tests

```bash
npm run test:scripts          # includes the new tooling/speckit/test/*.test.mjs suites
node tooling/speckit/bin/sync-check.mjs
npm run hygiene
```

Expected: all pass. `route-implementer.test.mjs` covers every case of SC-001; `sync-check.test.mjs` proves the
contract-drift plant fails; `guard-rails.test.mjs` proves no decision script or workflow reads the metrics.

## 2. Routing on a real feature

With a feature whose phase 2 names only `crates/...` paths:

```bash
node tooling/speckit/bin/route-implementer.mjs 2
# {"paths":[...],"phase":"2","profile":"rust-randy","rule":"stack:rust-randy"}
```

A phase naming `docs/` only gives `implementer-ivan` / `unmatched`; `crates/` plus `docs/` gives `mixed`; mission-ui
paths give `implementer-ivan` / `unmatched` until `lit-lilly` is configured.

## 3. Refusals

Edit `routing.json` locally to set `"default": "reviewer-renata"`; the script exits 1 naming it and prints nothing.
Restore the file.

## 4. Routing record

```bash
node tooling/speckit/bin/route-implementer.mjs 2 --record   # writes reviews/phase-2/route.json
node tooling/speckit/bin/route-implementer.mjs 2            # same line, writes nothing
```

Changing phase 2's paths so another profile would be chosen makes both calls exit 1 naming both profiles.

## 5. Stack lenses

```bash
node tooling/speckit/bin/review-plan.mjs phase 2
```

Lists the class's review lenses plus `rust-host`, `lit` or `svelte` for each stack the phase paths touch, whatever
the routed profile.

## 6. Shared contract

Change one character inside the shared-contract block of `.claude/agents/rust-randy.md`: `sync-check` fails naming
`rust-randy`. Make the same change in every implementer profile: it passes. Revert.

## 7. Landing record and scorecard

```bash
node tooling/speckit/bin/landing-record.mjs write specs/NNN-x --pr <n>    # in /ocelle-land, after the fold
node tooling/speckit/bin/profile-scorecard.mjs generate
node tooling/speckit/bin/profile-scorecard.mjs check                      # exit 0
node tooling/speckit/bin/profile-scorecard.mjs refresh                    # network; then generate again
```

Run `generate` twice: identical file. Edit the scorecard by hand: `check` exits 1.
