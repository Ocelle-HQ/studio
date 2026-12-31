# Phase 3 review round 3: fixes

Tested candidate: `2cc635582813e935474745f0ba6bf0f560c50ba6`. Red commit: `8661580682df970b0aa6e7bd30e873b4d900be6e`
(`red-commits` label `fix-3`, `red-fix-3.log`). In that log, `OP-01: profileParts handles a long adversarial heading
line in linear time` fails on its own assertion: the child process that runs `profileParts` on the adversarial lines
is killed at the 5 s limit (the 5,003-character line alone took about 18 s, landing note L1-03). The other three
failures in the log are the three hygiene tests that need `yaml` in the check worktree (approvals row
tdd-gap-phases-2-8). The table test `OP-01: profileParts recognises the same heading lines as before the regex
rewrite` passes on the old code and on the fix, which pins today's matches.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| OP-01 | fixed | `OP-01: profileParts handles a long adversarial heading line in linear time` (red), with `OP-01: profileParts recognises the same heading lines as before the regex rewrite` (pin), in `tooling/speckit/test/sync-check.test.mjs` | `tooling/speckit/bin/sync-check.mjs` `profileParts`: `/^(#{1,6})(?:[ \t]+(.*?))?[ \t]*$/` becomes `/^(#{1,6})(?:[ \t]+(?![ \t])((?:[ \t]*[^ \t\n\r\u2028\u2029])*)[ \t]*)?$/`. The leading blank run is taken whole (the lookahead), and the text is a sequence of blanks followed by one non-blank, non-terminator character, so it ends at its last non-blank character and no blank run can be split two ways. Same groups: group 1 is the hashes, group 2 is undefined for a bare heading, `""` for hashes plus blanks, and otherwise the text without leading or trailing blanks. A line holding `\r`, `\u2028` or `\u2029` still does not match. Nothing else changed |

The equivalence was also checked outside the repository: the old and the new regex gave the same `exec` result
(match, group 1, group 2, and undefined versus `""`) on every string of up to 7 characters over
`# \t a b \r \n \u2028 \u2029 \u00a0 \v` and on 200,000 random heading-like strings (21,635,888 strings). The new
regex took 3 ms or less on adversarial lines of 100,000 to 150,000 characters.

Checks on the candidate: `node --test tooling/speckit/test/*.test.mjs` 384/384, `pnpm hygiene` 0 findings and in sync,
eslint clean on both files. `story-test.sh` in a clean worktree of the candidate: cargo passes, and node fails only on
the three `yaml` hygiene tests of tdd-gap-phases-2-8. In the main checkout, `scripts/contract` tests and three
kitty-stub openapi tests also fail, for reasons in the environment: the sandbox account name appears in a fixture, and
a generated `routes.json` is missing. The clean worktree skips or passes them, and this fix touches neither.
