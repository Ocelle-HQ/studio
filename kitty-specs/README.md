# Mission records

The directories here are the Spec Kitty mission records (specs, plans, decisions, task and review notes) of the
**previous code base**, imported with it (studio#2). The code is kept as reference material for a rebuild on Ocelle
components, and these records are kept as reference history: they explain why that code is the way it is. They are not
the plan for current work, and their constraints, gates and timings describe the previous repository unless a current
issue adopts them.

- Issue numbers in the records belong to the former private tracker and are written `legacy#N`; upstream numbers are
  `spec-kitty#N` and `spec-kitty-design#N`. [LEGACY-REFERENCES.md](LEGACY-REFERENCES.md) maps each legacy number to its
  mission record and current Studio issue.
- The records were rewritten mechanically (`node scripts/hygiene/legacy-refs.mjs`) and edited by hand only where the
  hygiene findings named them; otherwise they read as they were written.
- New records follow the redaction procedure in [docs/hygiene.md](../docs/hygiene.md); the hygiene gate rejects bare
  `#N` references here.
