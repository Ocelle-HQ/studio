# Data model: Constitution principle II allows the Spec Kit reader

No runtime data. The change touches these documents and entries:

| Entity | Location | Change | Pinned by |
|---|---|---|---|
| Principle I | `.specify/memory/constitution.md`, `### I. Screens perform no I/O` | none | G5 |
| Principle II | same file, `### II. Explicit host and app boundaries` | D8 sentence inserted after the Spec Kitty sentence; D7 scoping sentence appended | G1 to G4 |
| "What this replaces" | same file, `## What this replaces` | "(II, VII)" → "(II, VII; II now also allows the Spec Kit reader)" | G6 |
| Version line | same file, last line | Last Amended → commit date; version `1.0.0` | G7 |
| Principle headings | same file, `### I.` to `### X.` | none (ten) | G9 |
| `rust-host` lens | `tooling/speckit/governance/classes.json`, `lenses["rust-host"]` | names the Spec Kitty rule and the Spec Kit allowance | G8 |
| Guard test | `tooling/speckit/test/constitution-ii.test.mjs` | new | itself |
| `test:scripts` | `package.json` | runs the guard | CI |

Principle II after the change, as a sequence of sentences: (1) I/O only in adapters; (2) the Spec Kitty sentence,
unchanged; (3) the D8 sentence; (4) binding and Host/Origin, webview and credentials, unchanged; (5) the
architectural-change sentence, unchanged; (6) the D7 scoping sentence.
