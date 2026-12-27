'use strict';
// Node 22 treats a directory argument to `node --test` as a module to load; this entry point makes
// `node --test scripts/vendor` run the suite. `void`: a failing import is reported by node:test itself.
void import('./integrity.test.mjs');
void import('./ocelle.test.mjs');
