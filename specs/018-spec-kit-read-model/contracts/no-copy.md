# Contract: the no-copy check (FR-017, normative definition of "copied")

**Command:** `node scripts/spec-kit-contract/no-copy.mjs`, run inside `pnpm contract:check`.

The check reads every file as plain UTF-8 text. It never tokenizes Markdown, and never finds headings, tasks or
front matter.

## Sides

- **Corpus:** every tracked file under `contracts/spec-kit/fixtures/`. That is the raw trees, the model YAML and
  `PROVENANCE.md`. Only tracked files count, so an untracked file dropped into the corpus is not seen; the gate-proof
  plant is therefore an edit of a tracked file (below).
- **Studio:** every tracked file under `specs/`, `ops/` and `triage/`.
- **Stock set:** every file under each raw tree's `.specify/` and `.agent-commands/` directories, and Studio's
  `.specify/templates/`. This is the text the pinned Spec Kit version installs.

The check takes the repository root as an argument (default: the current checkout), so its tests run it over small
scratch trees.

## Normalization

Both sides are normalized the same way:

- CRLF becomes LF;
- every run of whitespace becomes one space;
- leading and trailing space is trimmed.

Case is kept.

## Findings

A corpus file is reported for either of these:

1. **Name copy.** A path segment of the corpus file that matches `^(\d{3,}|\d{8}-\d{6})-(.+)$` has a slug (group 2)
   equal to the slug of a directory or file name directly under Studio's `specs/`, `ops/` or `triage/` (`.md`
   dropped, prefix stripped the same way).
   - Output: `no-copy: <corpus path>: feature name copied from <studio path>`
2. **Body copy.** The normalized corpus text and the normalized text of a Studio file share a substring of at
   least **200 characters**, and the substring does not occur in any normalized stock-set file.
   - Output: `no-copy: <corpus path>: text copied from <studio path> (<n> chars)`
   - The output prints no matched text.

The check exits 1 on any finding and exits 0 when it finds none. A clean run prints `no-copy: 0 findings`, which
contains neither `feature name copied from` nor `text copied from`, so the plant tokens never appear in the clean
output.

It fails closed in two cases:

- it exits 2 when either side has zero files;
- it exits 2 when the stock set is empty.

So a missing corpus is never a pass.

## Method

The method is informative: any method that gives the same findings is allowed. The check slides a 200-character
window over the corpus text, step 1, and hashes each window into a set. It looks the windows up against the
corresponding windows of the Studio files, then drops every hit that also occurs in the stock-set window set.

## Tests

`scripts/spec-kit-contract/no-copy.test.mjs` builds each case as a small scratch tree (a few files per side) and runs
the check on it. Only the first case reads the real checkout.

- The clean corpus of the checkout passes.
- A Studio feature directory name used as a corpus directory fails, as a name copy. This test is the proof of the name
  copy: a gate-proof plant cannot add a tracked path.
- A paragraph of 250 characters or more from a Studio `research.md`, pasted into a corpus file, fails as a body copy.
- The stock quality-checklist text, present in both a raw tree and `specs/*/checklists/requirements.md`, does not
  fail.
- A 199-character shared run does not fail.
- An empty corpus exits 2, and an empty stock set exits 2.

## Gate-proof plant

The seeded-copy plant in `gates/plants/contract/plant.json` is an anchored `edits` overlay on the tracked
`contracts/spec-kit/fixtures/PROVENANCE.md`. It replaces one anchor line with that line plus a paragraph of at least
250 characters taken from a Studio `specs/` document that is not in the stock set. Its `expectFailPattern` is
`text copied from`.

The target is `PROVENANCE.md` (a model YAML file would also do), never a file under the raw trees: a plant entry whose
target names the raw-tree path would itself be a no-parse finding (R13).
