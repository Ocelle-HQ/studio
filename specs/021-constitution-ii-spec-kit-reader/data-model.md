# Data model: Constitution principle II allows the Spec Kit reader

No runtime data. The change touches these documents and entries:

| Entity | Location | Change | Pinned by |
|---|---|---|---|
| Principle I | `.specify/memory/constitution.md`, `### I. Screens perform no I/O` | none | G5 |
| Principle II | same file, `### II. Explicit host and app boundaries` | D8 sentence inserted after the Spec Kitty sentence; D7 scoping sentence appended | G1 to G4 |
| "What this replaces" | same file, `## What this replaces` | "(II, VII)" → "(II, VII; II now also allows the Spec Kit reader)" | G6 |
| Version line | same file, last line | Last Amended → commit date; version stays `1.0.0` | G7 (date only); the version is checked once in quickstart step 3 and the phase review |
| Principle headings | same file, `### I.` to `### X.` | none (ten) | G9 |
| `rust-host` lens | `tooling/speckit/governance/classes.json`, `lenses["rust-host"]` | becomes the exact string of plan.md P2 (Spec Kitty rule, Spec Kit allowance, "no other adapter" limited to Spec Kit files, marker check open to any adapter, spawn-site checks) | G8 |
| Guard test | `tooling/speckit/test/constitution-ii.test.mjs` | new | itself |
| `test:scripts` | `package.json` | runs the guard; added by the implementer's green commit, not the red commit | CI |

Principle II after the change, as a sequence of sentences: (1) I/O only in adapters; (2) the Spec Kitty sentence,
unchanged; (3) the D8 sentence; (4) binding and Host/Origin, webview and credentials, unchanged; (5) the
architectural-change sentence, unchanged; (6) the operator's D7 scoping sentence, "The read rules above bind the
product hosts and their adapters, not Studio's own development flow tooling.", which scopes (2) and (3) only, so (1),
(4) and (5) keep their reach. Sentences (2) to (6) span lines in the hard-wrapped file; the guard compares them with
whitespace collapsed (plan.md P1).
