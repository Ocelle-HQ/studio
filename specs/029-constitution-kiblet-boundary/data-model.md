# Data model: How Studio may write to Kiblet and where the password is typed

No runtime data. The change touches these texts:

| Entity | Location | Change | Pinned by |
|---|---|---|---|
| Principle II | `.specify/memory/constitution.md` | settled text added after "credentials never reach a webview." | G1 to G4, G10, G11 |
| Principle I, principle headings | same file | none | G5, G9 |
| "What this replaces" | same file | the parenthesis about II | G6 |
| Version line | same file | 1.2.0, Last Amended | G7 |
| `rust-host` lens | `tooling/speckit/governance/classes.json` | its string of plan.md P2 added at the end | G8 |
| `lit` and `svelte` lenses | same file | the common string of plan.md P2 added at the end of each | G8 |
| Rust profile | `.claude/agents/rust-randy.md`, "Host boundaries" | one bullet | G12 |
| Architecture units | `tooling/speckit/architecture-review.md`, row `crates/` | one sentence, one source | G12 |
| Architecture units | same file, row `apps/desktop` and `apps/dashboard` | one sentence, one source | G12 |
| Decision record | `specs/029-constitution-kiblet-boundary/spec.md` | this mission's spec | G13 |

Principle II after the change, as a sequence: (1) I/O only in adapters; (2) Spec Kitty; (3) Spec Kit reader; (4) host
servers, webview and credentials; (5) to (8) the settled text, T1 to T4; (9) the architectural-change sentence; (10) the
scoping sentence about "the read rules above". Sentences 1 to 4, 9 and 10 are unchanged. Sentence 10 stays last; that
the settled text binds only the Studio app is D21, recorded in the spec.
