# Contract: the manifest check for two packages

`pnpm manifest:check` = `node scripts/check-manifest.mjs && node scripts/typings.mjs --check && node --test
scripts/check-manifest.test.mjs`. Only the first part changes here; the third came with specs/029.

| Package | Prefixes of its events | Manifest |
|---|---|---|
| `packages/mission-ui` | `sk-`, `studio-` | `packages/mission-ui/custom-elements.json` |
| `packages/studio-rules` | `studio-` | `packages/studio-rules/custom-elements.json` |

The table is in `scripts/manifest-packages.mjs`. A package is added there by a change to that file only.

mission-ui had only `sk-` until main was merged on 2027-01-02: specs/029 put a screen with `studio-` events there. The
operator chose to allow both in mission-ui and to keep studio-rules strict. `scripts/manifest-rules.mjs` is the file of
specs/029 with the rule for literal event names, which needs TypeScript.

**Rules, for each listed package**

1. The committed manifest equals the one made again, byte for byte.
2. Every event name starts with a prefix of its package, followed by at least one character.
3. An element marked `@screen` has a `status` property.
4. Every dispatch in its `src/` has a literal name that its own manifest declares.

**Every other package** under `packages/`: a dispatch must be declared in mission-ui's manifest, as today.

All problems are listed, each with the package or file; exit 1 if there is one.

**What must fail, each with its plant**

| Wrong example | Text in the output |
|---|---|
| mission-ui element with another prefix (`rules-`) | `must start with 'sk-' or 'studio-'` |
| studio-rules element with an `sk-` event | `must start with 'studio-'` |
| studio-rules element with another prefix (`rules-`) | `must start with 'studio-'` and the event's name |
| studio-rules source that sends an event it does not declare | `is dispatched in source but not declared` |
| a changed committed manifest of studio-rules | `manifest drift` and the package's path |

`scripts/manifest-packages.test.mjs` is in `test:scripts`, so the hygiene gate runs it, without an install. It tests rules
2 and 3 and, for rule 4, only the comparison of given event names with the declared ones. The scan that finds the names
in the sources needs TypeScript. It is in `scripts/manifest-rules.mjs` and is proven by the plant for the event that
is not declared.
