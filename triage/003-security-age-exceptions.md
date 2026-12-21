---
triage: 003
issues: [4]
decision: mission
class: governance-security
areas: [security, ci-perf, docs-hygiene]
target: "security-age-exceptions"
in_scope: [4]
out_of_scope: [3, 50, 54, 56]
semver: none
spec_prompt: "Per triage 003 and the operator decision of 2026-12-21 on #4, add verified, time-boxed security exceptions to the 14-day minimum release age: one exceptions file as the single source of truth, pnpm minimumReleaseAgeExclude and locked-fetch kept in step with it, the Cargo rule and docs referencing it, and a test-first hygiene rule with plants plus an OSV-backed CI check, never a blanket switch."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-21T15:40:18Z
---
# Triage 003: Verified, time-boxed security exceptions to the 14-day release age

## Issues read

- **#4 CI, main ruleset and supply-chain policy** (open, label `setup`, part of #1). Its "Supply chain" section set
  the 14-day age gate for transitive npm dependencies (pnpm `minimumReleaseAge`) and the same rule for Cargo where
  the tooling allows it. The operator comment of 2026-12-20 made CI lean and listed the active gates. No sub-issues.
  The age gate itself landed in #43.
- **Operator note, 2026-12-21** (no separate issue; #4 is the tracker), verbatim: "remove the 14 day rule when
  fixing vulnerabilities". The 14-day minimum stays for everything else. A version that fixes a known vulnerability
  may be younger, through an explicit, verified, time-boxed exception, never a blanket switch. The orchestrator's
  requested design (eight points) is taken as the input to the spec, not as a settled plan.

## Related work found

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| #43 | PR, merged | prior work | Introduced `minimumReleaseAge: 20160` with "no exclusions", the Dependabot 14-day cooldown and the age check in `.github/scripts/locked-fetch.mjs`; this mission changes that policy. |
| #1 | epic | parent of #4 | Repository setup; no separate scope here. |
| #3 | issue, open | out of scope | Licence, README and community files. #4 asks to record the age policy in `CONTRIBUTING.md`, which does not exist yet; that file belongs to #3. This mission documents in `docs/ci.md` and `README.md` only. |
| #50 | issue, open | out of scope | Replacing the vendored `@ocelle/*` packages. `scripts/vendor/ocelle.mjs` has its own 14-day check for upstream's Node and pnpm; exceptions do not apply to it unless the spec decides otherwise. |
| #54, #55 | issue and PR, open | adjacent, out of scope | Lockfile hygiene hardening in `scripts/hygiene/`. Same files, no overlap in intent; the new rule must merge cleanly with #55 whichever lands first. |
| #56, #57, #58, #59 | Dependabot PRs | out of scope | Ordinary version updates under the cooldown, not security fixes; none needs an exception. |
| `.github/dependabot.yml` | config | touched | Already says security updates are not delayed by the cooldown; the comment must now point to the exceptions file, since pnpm would still refuse a young fix. |
| `scripts/hygiene/` (`rules.mjs`, `cargo-pins.mjs`) | hygiene gate | touched | Home of the new rule and its plants. |
| `scripts/gate-proof/locked-fetch.test.mjs` | tests | touched | Pins the age behaviour of the locked fetch; gains exception cases. |
| `specs/`, `ops/`, earlier `triage/` | flow records | none | No feature or op in progress; this is the first triage record, so no fold target exists. |

## Decision and class

**Decision: mission. Class: governance-security.** The change is to supply-chain policy and to what may merge: it
adds an exception path to a security control, a new hygiene rule, and a CI step that queries an external service
(api.osv.dev). The class table names "CI security, hygiene rules, supply-chain policy" as governance-security,
which is a mission class. It is not one bounded op: it spans npm (pnpm config and locked fetch), Cargo (rule and
possibly a new age check), the hygiene gate, CI and docs. It also has open design questions (below) that a spec
must settle. The working branch is named `op-...`; by this record the work is a mission, and the operator may rename
the branch or keep it.

**Areas:** `security` (the exception path, `.github/**`, `pnpm-workspace.yaml`, `scripts/hygiene/**`),
`ci-perf` (a new or changed CI job with network access and a plant, the `all` aggregate, run cost), `docs-hygiene`
(`docs/ci.md`, `README.md`, config comments). `rust-host` is not an area: no crate, `Cargo.toml` or `Cargo.lock`
changes are planned. If a Cargo age check touches them, the spec adds the area.

**Review depth** (`review-plan.mjs plan governance-security --areas security,ci-perf,docs-hygiene`): at least 12
agent calls for one phase (triage 1, spec check 1, squad round 1 with 5 lenses, refute 1, analysis 1, implement 1,
phase review 1, landing review 1), plus 2 per extra phase.

**No constitution change.** Principle IX says that quality and security standards are not relaxed without explicit
operator approval; the operator note of 2026-12-21 is that approval for the policy. The constitution itself is
unchanged.

**Semver: none.** No product surface, screen, host or contract changes; only repository tooling, CI and docs.

## Scope

In scope (from #4 and the operator note):

1. One source of truth, for example `.github/security-age-exceptions.json`. Each entry has ecosystem, package,
   exact version, advisory id (GHSA or CVE), the vulnerable range it fixes, the reason, the date added, and an expiry
   (the date the version turns 14 days old, after which the entry must be removed). The advisory evidence is recorded
   in the entry.
2. pnpm: `minimumReleaseAgeExclude` in `pnpm-workspace.yaml` kept in step with the file, exact `name@version` only,
   never a bare name or wildcard.
3. `.github/scripts/locked-fetch.mjs` applies the same exceptions, for that exact version only.
4. Cargo: the review rule and docs refer to the same file. A Cargo age check that uses it is added only if one
   exists or is cheap; the spec records which.
5. A hygiene rule, test-first with plants, that fails on: no valid advisory id; recorded advisory evidence that does
   not list the package, or a version that is not a patched version; a pnpm exclusion with no matching entry, or a
   mismatch; an entry past its expiry. The offline hygiene check verifies shape and consistency. A CI job verifies
   the advisory against api.osv.dev.
6. Only the fixed `package@version` is exempt. Its new transitive dependencies still need 14 days unless separately
   justified. Integrity checks and exact pins are unchanged.
7. Docs: `docs/ci.md` "Supply chain", `README.md`, and the comments in `pnpm-workspace.yaml` and
   `.github/dependabot.yml`.
8. A report of the repository settings needed. Read-only check on 2026-12-21: `dependabot_security_updates` is
   **disabled** on the repository; the vulnerability-alerts endpoint could not be read from this environment.

Out of scope: `CONTRIBUTING.md` (#3); the vendored toolchain age check in `scripts/vendor/ocelle.mjs` (#50); any
change to the 14-day value or the Dependabot cooldown for non-security updates; GitHub Actions exceptions (Actions
are SHA-pinned and have no pnpm-style age gate; the spec may revisit this); changing repository settings (the
operator does that).

## Risks and open questions

For the spec and the plan. None of them blocks scoping.

- **Transitive dependencies of a fix (point 6 against point 5).** A young transitive dependency pulled in by the fix
  has no advisory of its own, so the hygiene rule as written would reject any entry for it. The spec must decide one
  of these: wait 14 days for such a dependency; allow a linked entry kind (`required-by` an advisory entry, with the
  same expiry rule); or require an operator-approved entry with a reason.
- **Who approves an entry.** The constitution needs operator approval for exceptions. The spec must decide whether
  every entry records an operator id or approval reference (checked by the rule), or whether the merge is the
  approval.
- **Expiry is time-dependent.** An expired entry fails the hygiene gate on every PR, unrelated ones too, on the day it
  expires. That is a deliberate forcing function, but it can surprise others. Tests need an injectable clock (as
  `locked-fetch.mjs --now` already has). Consider a scheduled check that warns before expiry.
- **The OSV job and CI cost and reliability.** A network-dependent check must fail closed, but an OSV outage must not
  block unrelated PRs. If the job runs only when the exceptions file changes, the gate-structure rule (a skipped or
  missing required gate never counts as success) must still hold. The job needs a plant and a proof leg, and it must
  be part of `all` or documented as not required. The run budget recorded in #4 must stay lean.
- **What counts as advisory evidence.** The spec must name the recorded fields (OSV id and aliases, affected ranges,
  fixed versions, the `modified` timestamp) and how the offline rule checks that the version is in a fixed range
  (semver for npm, Cargo semver for crates), without a network call.
- **pnpm 11.18.0 semantics of `minimumReleaseAgeExclude`.** Research must confirm that this version accepts exact
  `name@version` entries and exempts only that version, and how it treats a peer-suffixed snapshot.
- **Cargo age check.** Cargo has no release-age setting. A check against the crates.io API (`created_at` per version
  in `Cargo.lock`) is possible but adds a network job. The plan decides whether it is cheap enough or whether review
  stays the control.
- **Dependabot security updates are disabled.** Without them, nobody proposes fixes automatically, and the exception
  path is reached only by hand. Enabling them is an operator setting, outside this repository.
- **Concurrent edits.** #55 changes `scripts/hygiene/` too; whichever lands second rebases.
