# Quickstart: validating security age exceptions

Prerequisites: Node 22, the repository checkout. `node .github/scripts/locked-fetch.mjs yaml ajv` for the hygiene run
(or a `pnpm install`).

## 1. Normal state (empty file)

```bash
node scripts/supply-chain/check.mjs --online     # supply-chain: 0 entries (no advisory lookup); cargo: 63 crates ≥ 14 days
pnpm hygiene                                      # no security-age-exception findings
```

Expected: both exit 0; no request to api.osv.dev.

## 2. Unit and rule tests

```bash
node --test scripts/supply-chain scripts/gate-proof/locked-fetch.test.mjs scripts/hygiene
```

They cover every defect code in [data-model.md](data-model.md), the patched-version rule (multi-block, multi-event,
`last_affected`, `GIT`), the expiry boundary instant, the locked fetch accepting exactly an excepted young version and
refusing its young unexcepted dependency, and the online check against a controlled advisory and index source
(including 404, withdrawn, malformed JSON, network error).

## 3. Plants (gate proof)

```bash
node scripts/gate-proof.mjs leg --gate hygiene      --out proof-output/fragments
node scripts/gate-proof.mjs leg --gate supply-chain --out proof-output/fragments
```

Expected: each planted defect fails its gate with its own message pattern; the clean run passes.

## 4. End to end with a real advisory (manual, not committed)

In a scratch branch, pick a historical fix such as `semver@7.5.2` (GHSA-c2qf-rxjj-qqgw) and run the add helper with
`--now` set to three days after that version's publish time. Expected: the entry and the `semver@7.5.2` exclusion are
written; `check.mjs --online --now …` passes; changing the entry's version to `7.5.1` fails with "not a fix"; moving
`--now` past `expires` fails with "expired".
