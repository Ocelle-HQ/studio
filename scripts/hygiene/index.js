'use strict';
// Node 22 treats a directory argument to `node --test` as a module to load; this entry point makes
// `node --test scripts/hygiene/` run the suite. `void`: a failing import is reported by node:test itself.
void import('./hygiene.test.mjs');
void import('./cargo-pins.test.mjs');
void import('./rust-toolchain.test.mjs');
void import('./public-repo.test.mjs');
void import('./legacy-refs.test.mjs');
void import('./security-age-exception.test.mjs');
void import('./supply-chain-gate.test.mjs');
