# Research: The Rules screens

Measured on this branch at `80289dd`, on a Linux machine with 4 processors, unless a line says otherwise. What is marked
"round 1" was probed again at `4d1dab1` after the first plan review, with Node 22.24.0, Chromium revision 1243 and the
vendored library.

## R1 Where the screens live

**Decision**: a new package, `packages/studio-rules`, with its own manifest.

**Why**: `scripts/typings.mjs` reads only `packages/mission-ui/custom-elements.json`. An element in mission-ui is
written into `packages/mission-shell/src/generated/elements.d.ts` and then needs a row in the shell's intent table
(triage 030, fact 2). A new package avoids this without a list of exceptions. Its sources are covered by eslint,
stylelint, no-I/O and the data-driven gate, because their patterns are `packages/*/src`.

**Rejected**: mission-ui with a separate entry (needs an exception list in the generator, and mission-ui's type check is
dormant because of removed packages); changing the shell (forbidden by the operator).

## R2 How the flow gets usable red and green

**Decision**: `*.test.mjs` files with `node --test`, in a suite of their own, `studio-rules`, with one narrow exception
([contracts/story-suite.md](contracts/story-suite.md)).

**Why a suite of its own**: the story flow's `node` suite runs every `*.test.mjs` outside `scripts/contract/`. In it,
every other mission that touches a script would need a Chromium.

**Why the exception** (round 1): a failing browser test in the `node` suite always gives exit 2, "missing packages",
never
1. Playwright and Vite try the optional packages `bufferutil` and `fsevents`, which are not installed, and the flow
   counts a missing package in a failing file as no evidence (specs/014, R1-02). The imports come from
   `playwright-core/lib/utilsBundle.js` and `vite/dist/node/chunks/chunk.js`. With the exception in a copy of the
   runner:

| Test | Suite `studio-rules` | Suite `node` |
|---|---|---|
| failing assertion, Playwright | 1 | 2 |
| failing assertion, Vite | 1 | 2 |
| passing, Playwright | 0 | not run |
| failing, and the test itself tries `bufferutil` | 2 | not run |
| failing, another package is missing | 2 | not run |
| failing, a relative module is missing | 2 | not run |

The existing 277 tests of the runner and the selection still passed with it.

**Order**: the flow judges a red commit with the tooling that is already committed. So the suite is phase 1 and the
package starts in phase 2. New packages must be installed before the red commit runs, so `package.json`, the lockfile,
stubs and the test helper go into a scaffold commit first, as `story-config.yml` describes. That commit changes the
lockfile and therefore selects all suites, Rust included, in phase 2; phase 1 changes the tooling and does the same.

**Rejected**: Vitest's browser mode. It works with the installed browser (one test, 1.9 s), but needs more in the flow's
tooling. The exception for all node tests: it would change R1-02 for everyone. No recorded red for browser tests: US8-4
would not hold.

## R3 Which browser

Playwright 1.62.1 expects Chromium revision 1234. This machine has revision 1243 and cannot download another one. The
screens' tests start it by path and passed a first probe. CI uses the revision that Playwright expects. The tests check
behaviour, structure and sizes with tolerance, not pixels, so the difference is acceptable. The version is printed.

## R4 Literal text, marks and copying

Probe: a Lit element with the vendored `ocelle-dialog` and `ocelle-facts`, text pieces in `white-space: pre-wrap`, and
`ocelle-pill-tag` as the mark inside the running text.

- The mark sits in the line and wraps with it, in the dialog and in a fact.
- Text: `a`, two spaces, `b`, zero-width space, `c`, two no-break spaces, `d`, carriage return, `X`, line feed, `e`,
  five spaces, `f`, tab, `g`. Selecting it and pressing Ctrl+C with the `copy` listener gave exactly the same string.
- The listener uses `Selection.getComposedRanges` where it exists and the shadow root's `getSelection` otherwise.

Round 1:

- *Direction characters.* Without a box, U+202E showed the rest of the text backwards with its mark at the end. A stray
  U+2069 with U+202E turned the text after it around. With each raw character in an `inline-block` box, both texts and
  one with U+2066 and U+202A showed the stored order, the marks in place and the neighbour outside unchanged.
- *Right-to-left.* A Hebrew text that begins with U+200B is laid out from right to left when the marks have `dir="ltr"`.
- *Copying with the boxes.* A text with U+200B, U+202E, U+2066, U+2069, U+2028, no-break spaces, a carriage return, a
  line feed, a tab and rows of spaces came back unchanged. Copying from both field elements gave their own text when the
  listener left form fields alone.
- *Name of a tile.* axe reports `label-content-name-mismatch` if `label` has a mark's words and the visible mark differs
  from it, for example only by brackets. With the words in brackets in both places it reported nothing, for eight texts
  with different hidden characters and a row of spaces.
- *Hidden characters by property.* The properties hold 4,273 code points, most of them not assigned. Of the ones in `Cf`
  that are not "default ignorable", 13 are visible signs of Arabic, Syriac and Kaithi; data-model.md names them. The
  blank sign U+2800 has none of the properties. The set `RGI_Emoji` contains the flags with tag characters. It needs the
  `v` flag of regular expressions; TypeScript accepts it in a literal only for a newer target, so the pattern is built
  with `new RegExp`.
- *Announcements.* A new `ocelle-notice announce` with the same words as the one before writes them into its live
  region.
- *Kinds of work.* `ocelle-pill-tag interactive` with `aria-pressed` is a toggle button. A `role="group"` around them
  has its name and its error text in the accessibility tree.
- *Reflow.* At 320 × 256 with a dialog of 2 and of 40 paragraphs and three actions, Tab reached the close button, the
  body and all actions, and each was scrolled fully into view.
- *axe.* `target-size` runs only when it is switched on; it then reported two buttons of 12 pixels. One run on a small
  page took 30 to 100 ms.
- *A row that is too wide* in an open dialog: only the dialog's `body` part shows it (`scrollWidth` 948, `clientWidth`
  356 at 390 pixels). No other element of the probed pages was reported.

**Rejected**: `user-select: none` for the marks (a second style exception, and browsers still turn no-break spaces into
spaces); the library's `ocelle-code-block` (copies exactly, but cannot hold marks); its prose style for `pre` (a filled
box around every text, also in tiles).

The rules for hidden characters are written from the behaviour that FR-008 describes. Kiblet's own code has another
licence and is not copied.

## R5 The browser in CI

| Way | For | Against |
|---|---|---|
| **Playwright's pinned download** (chosen) | Revision fixed by the lockfile's Playwright version; small (headless shell only) | One more outside host; only the revision is pinned, the bytes are not checked (accepted by the operator, 2026-12-30) |
| Google Chrome of the runner image | Nothing to download | Its version changes without a commit, so a green branch can turn red or the reverse |
| The pinned Playwright image | Digest pinned; could make pixel baselines | `container:` is refused for gate jobs; starting it from the command downloads a very large image for each of two jobs |
| No CI, local only | No cost | Nothing protects the screens after the merge |

The cost in CI is not measured yet. It is measured with the first run on GitHub and written into `docs/ci.md`; until
then it is an estimate. Local times at the end of phases 3 and 5 come first (plan D10).

## R6 What the other gates mean for the code

- **data-driven**: refuses the literals `approved`, `done`, `draft`, `pending`, `complete` and others outside
  `src/defaults/`, stories and fixtures, and comparisons with `failed`, `open`, `text`, `unknown`, `changed` and others.
  D13 chooses other names. A type member or a property read named `approved` is refused too, so an answer has `yes:
  boolean`. A track count in CSS text such as `repeat(3, …)` is refused; written-out tracks pass. The names used in
  data-model.md passed (round 1). No exception is needed.
- **eslint**: element templates may not have `class=`, `style=` or raw controls such as `<button>`. `data-` attributes,
  `dir`, `tabindex`, `role` and `aria-` attributes pass (round 1). No exception is needed.
- **no-io**: refuses `window`, `location`, assigning `innerHTML` and more. The gallery page is outside `src/` and may
  read its own address.
- **stylelint**: layout properties with tokens. Checked with `gap: var(--ocelle-space-4)`, `display: inline-block` and
  container queries (accepted). `white-space` and `overflow-wrap` are refused, hence E-47. `pnpm lint:styles` takes
  about 6 s, so the two plants for E-47 add about 12 s to that proof leg, which took 76 s and has a limit of 4 minutes.
- **manifest**: events must be sent with a literal name directly in the element's source; so the element has one method
  with one branch per intent.

`pnpm manifest:check` takes 3.3 s. Five more plants add about 20 s to its proof leg, which has a limit of 3 minutes.

## R7 Limits that stay

- Only Chromium is tested. The desktop host uses other engines on each system.
- `getComposedRanges` is missing in older engines; the fallback was not probed there.
- Screen readers are not tested by hand; axe, the accessibility tree and the text of the live regions are.
- 320 × 256 pixels is checked for the mosaic, the longest modal and the form, not for every story.
- The bytes of the browser in CI are not checked (R5).
