# Research: Constitution principle II allows the Spec Kit reader

## R1. Who may commit the constitution edit

- **Decision**: the orchestrator commits `.specify/memory/constitution.md`, with text copied from the spec's decision
  record (D7, D8); the implementer never edits it.
- **Rationale**: `tooling/speckit/bin/scope-check.sh` denies that file to the `implement` role, and FR-009 makes the
  wording the operator's. The orchestrator relays the operator's text; a copy from the spec keeps it verbatim.
- **Alternatives considered**: the implementer edits it (fails the scope check and puts an agent between the operator
  and the text); the operator commits it by hand (allowed, but slower; the orchestrator's commit is reviewed anyway).

## R2. Test-first for a prose amendment

- **Decision**: a guard test (`tooling/speckit/test/constitution-ii.test.mjs`) pins the amended text and the lens
  entry, and is the phase's red commit on its own (its `package.json` entry comes with the green commit). No
  `tdd-exempt.md`; the sync check does not read `classes.json`, so G8 is the lens text's only check.
- **Rationale**: constitution VIII asks for a red test where behaviour changes. The lens text changes what reviews
  check (behaviour of the flow), and the guard makes a later silent weakening of the Spec Kitty rule or of the
  allowance fail in CI, which serves FR-003 and #99's "stays as strict as it is". `tdd-check.sh` exemption kind
  `docs-only` would not apply anyway: `classes.json` and `package.json` are not documentation.
- **Alternatives considered**: `tdd-exempt.md` kind `no-behaviour` (leaves the rule unguarded and the lens change
  untested); a test that reads the spec at run time to get the expected text (couples the guard to the spec, which
  may be edited after the mission).

## R3. Where `classes.json` is consumed and checked

- **Decision**: only `lenses.rust-host` changes; no install step is needed.
- **Rationale**: `classes.json` lives only in `tooling/speckit/governance/` and is read at run time by
  `review-plan.mjs` and the agent profiles; `sync-check.mjs` checks installed copies of extensions, skills and
  workflows, and the lens text has no copy (a repository search for the current lens text finds only `classes.json`
  and this mission's records).
- **Alternatives considered**: a new lens named for principle II (changes the class/area model, which is out of scope).

## R4. Docs that cite principle II at the mission base

- **Decision**: no doc changes expected; the search is repeated at the final commit.
- **Rationale**: User Story 4's exact search command (`spec.md`), run at `fabdea9`, finds outside history and this
  mission: `.specify/memory/constitution.md:12,22,105` (the constitution itself, "(II, VII)" included),
  `.claude/skills/speckit-converge/SKILL.md:225` ("Constitution II" as an example citation format),
  `.claude/skills/studio-issue-writing/SKILL.md:28,45` ("host boundaries", naming the topic only) and `README.md:258`
  ("I/O is allowed only under `apps/*` and `crates/*`", which restates principle II's first sentence). None of them
  disagrees with the amendment: the D7 scoping sentence scopes only the read rules, so README's I/O sentence keeps its
  meaning. An earlier search with another pattern set missed these hits; case-insensitive patterns also matched
  "(ii)" in `LICENSE` files and "constitution II" in vendored code, which the command now leaves out (case-sensitive
  patterns; `vendor/` and `LICENSE` files excluded).
- **Alternatives considered**: adding a docs page on the host read rules (not asked for; would duplicate the
  constitution).

## R5. "Feature folders" in the D8 wording

- **Decision**: read in context as a Spec Kit project's feature folders (`specs/<NNN-name>/` by default); the spec
  states this in its Terms (SPEC-2-03, squad fix), and the constitution wording stays the operator's.
- **Rationale**: the D8 sentence opens with "Spec Kit … is the one tool whose files a host may read" and names "a
  project's `.specify/` directory and feature folders", so the folders are the Spec Kit project's. Spec Kitty's
  `kitty-specs/` stays under the unchanged Spec Kitty sentence that precedes it.
- **Alternatives considered**: asking the operator to change the wording (the operator has fixed it; the spec can
  carry the reading).
