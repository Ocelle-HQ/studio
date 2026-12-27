'use strict';
// Node 22 treats a directory argument to `node --test` as a module to load; this entry point makes
// `node --test scripts/supply-chain/` run the suite. `void`: a failing import is reported by node:test itself.
void import('./semver.test.mjs');
void import('./patched.test.mjs');
void import('./exceptions.test.mjs');
void import('./workspace.test.mjs');
void import('./plant-entry.test.mjs');
void import('./osv.test.mjs');
void import('./check-online.test.mjs');
void import('./cargo-age.test.mjs');
void import('./check-helpers.test.mjs');
void import('./pnpm-lock-reader.test.mjs');
