'use strict';
// Node 22 treats a directory argument to `node --test` as a module to load; this entry point makes
// `node --test scripts/hygiene/` run the suite. `void`: a failing import is reported by node:test itself.
// Every `*.test.mjs` in this directory must be imported here, which `entry-points.test.mjs` checks.
void import('./hygiene.test.mjs');
void import('./cargo-pins.test.mjs');
void import('./rust-toolchain.test.mjs');
void import('./public-repo.test.mjs');
void import('./legacy-refs.test.mjs');
void import('./operator-id.test.mjs');
void import('./gitattributes.test.mjs');
void import('./entry-points.test.mjs');
void import('./dependabot-ignores.test.mjs');
void import('./security-age-exception.test.mjs');
void import('./supply-chain-gate.test.mjs');
void import('./licence.test.mjs');
void import('./community-templates.test.mjs');
void import('./crate-names.test.mjs');
void import('./line-guards.test.mjs');
void import('./equivalence.test.mjs');
void import('./equivalence-fixtures.test.mjs');
void import('./sonar-exclusions.test.mjs');
