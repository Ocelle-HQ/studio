# Research: The Rules screens

Measured on this branch at `80289dd`, on a Linux machine with 4 processors, unless a line says otherwise.

## R1 Where the screens live

**Decision**: a new package, `packages/studio-rules`, with its own manifest.

**Why**: `scripts/typings.mjs` reads only `packages/mission-ui/custom-elements.json`. An element in mission-ui is written
into `packages/mission-shell/src/generated/elements.d.ts` and then needs a row in the shell's intent table (triage 030,
fact 2). A new package avoids this without a list of exceptions. Its sources are covered by eslint, stylelint, no-I/O and
the data-driven gate, because their patterns are `packages/*/src`.

**Rejected**: mission-ui with a separate entry (needs an exception list in the generator, and mission-ui's type check is
dormant because of removed packages); changing the shell (forbidden by the operator).

## R2 How the flow gets usable red and green

**Decision**: `*.test.mjs` files with `node --test`.

**Why**: the story flow's `node` suite runs every `*.test.mjs` outside `scripts/contract/`, wherever it is
(`tooling/speckit/bin/story-suites.mjs`). A `*.test.ts` in a new package is reported as uncovered, which is no evidence.
So nothing in `tooling/speckit` changes. New packages must be installed before the red commit runs, so `package.json`, the
lockfile and stubs go into a scaffold commit first, as `story-config.yml` describes. That commit changes the lockfile and
therefore selects all suites, Rust included, in phase 1.

**Rejected**: Vitest's browser mode. It works with the installed browser (one test, 1.9 s), but needs a fifth suite in the
flow's tooling.

## R3 Which browser

Playwright 1.62.1 expects Chromium revision 1234. This machine has revision 1243 and cannot download another one. The
screens' tests start it by path and passed a first probe. CI uses the revision that Playwright expects. The tests check
behaviour, structure and sizes with tolerance, not pixels, so the difference is acceptable. The version is printed.

## R4 Literal text, marks and copying

Probe: a Lit element with the vendored `ocelle-dialog` and `ocelle-facts`, text pieces in `white-space: pre-wrap`, and
`ocelle-pill-tag` as the mark inside the running text.

- The mark sits in the line and wraps with it, in the dialog and in a fact.
- Text: `a`, two spaces, `b`, zero-width space, `c`, two no-break spaces, `d`, carriage return, `X`, line feed, `e`, five
  spaces, `f`, tab, `g`. Selecting it and pressing Ctrl+C with the `copy` listener gave exactly the same string.
- The listener uses `Selection.getComposedRanges` where it exists and the shadow root's `getSelection` otherwise.

**Rejected**: `user-select: none` for the marks (a second style exception, and browsers still turn no-break spaces into
spaces); the library's `ocelle-code-block` (copies exactly, but cannot hold marks); its prose style for `pre` (a filled
box around every text, also in tiles).

The rules for hidden characters are written from the behaviour that FR-008 describes. Kiblet's own code has another
licence and is not copied.

## R5 The browser in CI

| Way | For | Against |
|---|---|---|
| **Playwright's pinned download** (chosen) | Revision fixed by the lockfile's Playwright version; small (headless shell only) | One more outside host; the archive has no checksum in this repository |
| Google Chrome of the runner image | Nothing to download | Its version changes without a commit, so a green branch can turn red or the reverse |
| The pinned Playwright image | Digest pinned; could make pixel baselines | `container:` is refused for gate jobs; starting it from the command downloads a very large image for each of two jobs |
| No CI, local only | No cost | Nothing protects the screens after the merge |

The cost in CI is not measured yet. It is measured with the first run on GitHub and written into `docs/ci.md`; until then
it is an estimate.

## R6 What the other gates mean for the code

- **data-driven**: refuses the literals `approved`, `done`, `draft`, `pending`, `complete` and others outside
  `src/defaults/`, stories and fixtures, and comparisons with `failed`, `open`, `text`, `unknown`, `changed` and others.
  D13 chooses other names. No exception is needed.
- **no-io**: refuses `window`, `location`, assigning `innerHTML` and more. The gallery page is outside `src/` and may read
  its own address.
- **stylelint**: layout properties with tokens. Checked with `gap: var(--ocelle-space-4)` (accepted).
- **manifest**: events must be sent with a literal name directly in the element's source; so the element has one method
  with one branch per intent.

`pnpm manifest:check` takes 3.3 s. Five more plants add about 20 s to its proof leg, which has a limit of 3 minutes.

## R7 Limits that stay

- Only Chromium is tested. The desktop host uses other engines on each system.
- `getComposedRanges` is missing in older engines; the fallback was not probed there.
- Screen readers are not tested by hand; axe and the accessibility tree are.
