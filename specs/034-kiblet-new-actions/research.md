# Research: Which new Kiblet actions the desktop app may use

## R1. Where the addition lives

- **Decision**: one section at the end of the record of 029, and one line at its top that points to it.
- **Rationale**: principle II names that file as binding. The earlier text stays readable as it was decided.
- **Alternatives considered**: a second record (needs a change of principle II); edits inside the old tables (the answers of
  #188 would no longer be easy to compare).

## R2. How to show that the answers of #188 did not change

- **Decision**: G14 takes the two edits out and compares the digest with the one pinned before.
- **Rationale**: it proves it mechanically, and it keeps doing so. The next addition has to change this check on purpose.
- **Alternatives considered**: review only.

## R3. Which derived guidance changes

- **Decision**: the `rust-host`, `lit` and `svelte` lenses.
- **Rationale**: a search for `029-constitution-kiblet` outside `specs/` and `triage/` finds `classes.json`, the guard,
  `rust-randy.md`, `architecture-review.md`, the constitution and one history file under `knowledge/`. Only the lenses
  name single writes and their confirmations; the others point to the record.
- **Alternatives considered**: a new sentence in `rust-randy.md` (the lens already reaches every Rust phase).
