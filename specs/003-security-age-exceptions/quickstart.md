# Quickstart: validating security age exceptions

Prerequisites: Node 22, the repository checkout. `node .github/scripts/locked-fetch.mjs yaml ajv` for the hygiene run
(or a `pnpm install`).

## 1. Normal state (empty file)

```bash
node scripts/supply-chain/check.mjs --online     # supply-chain: 0 entries (no advisory lookup); cargo: 63 crates ≥ 14 days
pnpm hygiene                                      # no security-age-exception findings
```

Expected: both exit 0; no request to api.osv.dev or registry.npmjs.org (no advisory lookup). The Cargo age check
does call index.crates.io, on every run (operator decision PLAN-CI-PERF-1-002 → a, "Always on"). In CI the job summary
says `0 entries`. Until triage 011 (a separate lane) is on `main` and merged into this branch, `pnpm hygiene` also
reports `private-repo-ref` on this feature's flow records (plan Constitution Check VII); that is not a finding of this
feature's rule.

## 2. Unit and rule tests

```bash
node --test scripts/supply-chain scripts/gate-proof/locked-fetch.test.mjs scripts/hygiene
```

They cover every defect code in [data-model.md](data-model.md) (including `age override`, `added date` and a
malformed `evidence.osv_id`), the patched-version rule (multi-block, multi-event, unsorted events, `limit`, `last_affected`,
`GIT`), the expiry boundary instant and the effective expiry of a parent with a later linked entry, `prune`, the
`pnpm-workspace.yaml` line editor, the locked fetch accepting exactly an excepted young version and refusing its young
unexcepted dependency, and the online check against a controlled advisory, registry and index source (404, withdrawn,
live id mismatch, publish time mismatch, `fix available`, `not required`, malformed JSON, network error, a stalled
fetch hitting the deadline, the summary and `::warning` lines). They inject every clock, timeout and fetch: the new
tests add under 3 s and open no socket outside localhost.

## 3. Plants (gate proof)

```bash
node scripts/gate-proof.mjs leg --gate hygiene      --out proof-output/fragments
node scripts/gate-proof.mjs leg --gate supply-chain --out proof-output/fragments
```

Expected: each planted defect fails its gate with its own message pattern; the clean run passes. The plants are
listed in [research.md](research.md) R-06: `supply-chain` has `fix available` and `publish time mismatch` (a generated
`semver@7.8.5` entry with run-time timestamps) and `not in index` (a `Cargo.lock` edit); `hygiene` gains an invalid
entry and an `age override`. Their generator, `scripts/supply-chain/plant-entry.mjs`, takes `--now`; its test
(`scripts/supply-chain/plant-entry.test.mjs`, in section 2) runs it with the clock moved 15
and 400 days ahead and checks that each expected pattern is still the one printed, so the plants do not age.

## 4. End to end with a real advisory (manual, not committed)

In a scratch branch, pick a historical fix such as `semver@7.5.2` (GHSA-c2qf-rxjj-qqgw) and run the add helper with
`--now` set to three days after that version's publish time. Expected: the entry and the `semver@7.5.2` exclusion are
written (no older patched 7.x release existed then, so the necessity rule holds); `check.mjs --online --now …` passes
and lists the entry as a `::warning`; changing the entry's version to `7.5.1` fails with "not a fix"; moving `--now`
past `expires` fails with "expired"; `add` for `semver@7.8.5` at today's date refuses with "fix available".
