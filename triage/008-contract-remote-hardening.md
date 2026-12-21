---
triage: 008
issues: [26, 51, 28, 30, 3]
decision: mission
class: governance-security
areas: [contract, security, ci-perf, docs-hygiene]
target: "contract-remote-hardening"
in_scope: [26, 51]
out_of_scope: [28, 30, 3]
semver: minor
spec_prompt: "Harden the contract tooling under scripts/contract per triage 008: fetchRef cleans up its temporary directory when git fetch or rev-parse fails (#26); the scheduled drift alert makes a stable release over an rc pin visible (#51 A); verify-remote reads the producer lane weights at a recorded core commit, not core HEAD (#51 B); gate C8 checks a tag pin's name offline against the service-v release pattern (#51 C). Each item test-first."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-21T15:40:44Z
---
# Triage 008: Contract tooling hardening (temp-dir leak, re-pin cue, pinned lane weights, offline tag check)

## Issues read

- **#26** (bug, open): `fetchRef` in `scripts/contract/remote.mjs` leaks its temporary directory when `git fetch` throws.
  Checked against the current code (HEAD and `origin/main` are identical under `scripts/contract/`): `fetchRef`
  calls `mkdtempSync` and then runs `git init`, `git fetch` and `git rev-parse` with no guard. A throw from any of
  the three leaves a `contract-remote-*` directory behind. `drift()` catches the throw before `head` is set, so
  `head.cleanup()` never runs. The claim holds. The fix also has to cover `rev-parse`, not only `fetch`.
  `isOnUpstreamMain` already cleans up in `finally` and does not leak.
- **#51** (enhancement, open): three non-blocking follow-ups from the review of #49 (merged as 6e093cd on main).
  - A: `drift.mjs` `summarise` (line 78) prints "Stable release … Re-pin" only into the summary text. When the bytes
    are unchanged, `drift()` returns code 0 and `.github/workflows/contract-drift.yml` exits 0 with no annotation.
    A green scheduled run sends no notification, so the cue goes unseen. Confirmed.
  - B: `verify-remote.mjs` (lines 75-81) runs `fetchRef('HEAD', { url: coreRepoUrl() })` and reads
    `src/specify_cli/status/progress.py` at core HEAD. The result is not reproducible. Confirmed. The issue says "PIN.json
    or the pins file", but the repository has no pins file. `contracts/spec-kitty/PIN.json` is the only pin record.
    The upstream `pins/read-service.source.yaml` is a file of the producer, not ours.
  - C: `check.mjs` `provenanceProblems` (line 113) accepts any non-empty `tag` for a tag pin. The release pattern
    (`RELEASE` and `releaseOrder`) lives in `remote.mjs`, which only verify-remote and drift use online. Confirmed.
- **#28** (enhancement, open): mission-shell test quality. Out of scope here (see Scope).
- **#30** (enhancement, open): mission-shell API, accessibility, tests and docs follow-ups. Out of scope here.
- **#3** (documentation/setup, open): licence, README and community files. Out of scope here.

## Related work found

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| #49 / 6e093cd | PR, merged | origin of #51 | Re-pinned to `service-v0.1.0-rc.5` and added the tag pin, the release-tag drift and the stable-release cue. #51 holds that review's non-blocking findings. |
| dc8558c | commit on main | context | Added the removed or relocated exit (4) to `drift.mjs`. A new exit or annotation for A must fit that exit-code table. |
| `.github/workflows/contract-drift.yml` | workflow | touched by A | Maps the exit codes to `::error` annotations. A new cue changes this mapping or its comment. |
| `gates/plants/contract/plant.json` | gate plant | touched by C | A stricter C8 may need a plant or a proof update. |
| `docs/ci.md` ("Contract drift"), `README.md` | docs | touched by A, B | Both document the exit codes, the re-pin procedure and verify-remote. |
| `contracts/spec-kitty/PIN.json`, `scripts/contract/update.mjs` | pin record and writer | touched by B (likely) | A recorded core commit is written by `contract:update`, read by verify-remote and validated by C8. |
| #28, #30 | issues | separate group | Both cover `packages/mission-shell`; no file overlaps with this group. |
| #3 | issue | separate group | Repository community files; no overlap. |
| PR 47 (this branch's base, unmerged) | PR | none | Speckit governance; does not touch `scripts/contract/`. |
| PR 53 / 05ce681 | PR, merged | none | Vendoring of ocelle-components and the mission-shell gate; does not touch `scripts/contract/`. |

There are no open specs, ops or earlier triage records (`specs/` and `ops/` have no entries; this is the first triage record).

## Decision and class

**Decision: mission.** Alone, #26 is a `bug-fix` op. #51, however, has open design questions and changes what a
gate accepts:

- A offers two behaviours, an `::error` annotation on a green run or a non-zero exit. A non-zero exit adds to the
  documented exit-code contract of `drift.mjs` (0/1/2/3/4) and to the workflow mapping.
- B needs a new field in the pin record (where it lives, how `contract:update` picks the core commit, and whether C8
  validates it) and a change to the documented re-pin procedure.
- C tightens gate C8, which decides what may merge.

#26 is folded into the same mission. It fixes the same function (`fetchRef`), which B calls with a pinned core ref.
That function is also the path through which every A and B test reaches the network stub (`CONTRACT_REMOTE_URL`,
`CONTRACT_CORE_URL`). Fixing it first gives the later phases a leak-free base and avoids two branches editing
`remote.mjs` at once.

**Class: governance-security.** The work changes a merge gate (C8), a CI workflow
(`.github/workflows/contract-drift.yml`) and the supply-chain pin of the vendored contract (the provenance record
and the reproducibility of its verification). Areas: `contract` (`scripts/contract/**`, `contracts/spec-kitty/PIN.json`),
`security` (`.github/**`, pin and supply-chain policy), `ci-perf` (the workflow and `gates/plants/contract`) and
`docs-hygiene` (`docs/ci.md`, `README.md`).

`cross-runtime-contract` was considered and not chosen, but this is a judgement the operator should check (see Risks).
B may write a field into `contracts/spec-kitty/PIN.json`, a path under `contracts/`. However, no Rust or frontend code
reads PIN.json: its only readers are `scripts/contract/*` and the drift workflow. No schema, generated type, event or
intent between the runtimes changes, so the `rust-host` and `frontend` lenses would have nothing to review. The
`contract` area still selects the contract lens for the squad and the phase review.

## Scope

In scope:

1. #26: `fetchRef` removes its temporary directory when any git step after `mkdtempSync` throws. A red test makes
   the fetch fail (an unreachable `CONTRACT_REMOTE_URL`, or a bad ref) and asserts that no new `contract-remote-*`
   directory remains. Keep the directory prefix and keep paths out of messages.
2. #51 A: a stable `service-v*` release over an rc pin is visible on an otherwise green scheduled run. The spec
   decides between an annotation and a distinct exit code and updates the workflow and `docs/ci.md` to match.
3. #51 B: verify-remote reads the producer lane weights at a recorded core commit. The spec decides where that
   commit is recorded and how `contract:update` sets it, and whether C8 checks its shape offline.
4. #51 C: C8 rejects a tag pin whose `tag` does not match the `service-v` release pattern, offline. The pattern
   gets one source of truth that both check.mjs and remote.mjs use, without adding a network import to check.mjs.

Out of scope, each for its own triage call:

- **#28 and #30** (`packages/mission-shell`): a different package and runtime (frontend/Svelte), different lenses
  (frontend, a11y, visual) and no file overlap with `scripts/contract/`.
- **#3** (licence and community files): repository governance and docs. It is unrelated to the contract tooling and
  partly done on main.

## Risks and open questions

- **Class (operator check).** The triage rule says that touching `contracts/` is `cross-runtime-contract`. If the spec
  records the core commit in `contracts/spec-kitty/PIN.json`, that path is touched. This record proposes
  `governance-security` because PIN.json has no Rust or frontend reader. If the operator prefers the literal rule,
  re-triage as `cross-runtime-contract` with the areas `contract`, `rust-host`, `frontend`, `security`, `ci-perf`
  and `docs-hygiene` (a larger review plan).
- **A: exit code versus annotation.** A non-zero exit turns the daily run red until someone re-pins. That is
  noisier, but nobody can miss it. An annotation on a green run may still go unseen, because GitHub notifies on
  failures. Either way, `docs/ci.md`, the workflow comment and the `drift.mjs` header must keep the exit-code table
  consistent.
- **B: which core commit.** Pinning the core commit makes verify-remote reproducible, but the producer's weights can
  then change unnoticed until the next re-pin. The spec should say whether drift or verify-remote also reports core
  HEAD differing from the pinned core commit, as information only.
- **B: verify-remote today.** The issue notes that verify-remote can go red from unrelated core changes. It also
  fetches all of core at depth 1. A pinned sha fetch must work against GitHub, which allows fetching a reachable sha.
- **C: existing pin.** The current pin (`service-v0.1.0-rc.5`) matches the pattern, so the stricter C8 does not turn
  main red. The gate plant and proof may need an extra planted failure.
- **#26 test isolation.** The test must count only directories it could have created, for example by using a private
  `TMPDIR` for the child process, so that parallel test files do not make it flaky.
- **Branch base.** This branch is based on the unmerged PR 47. The mission's work on `scripts/contract/` should branch
  from `origin/main`, where those files are identical.
