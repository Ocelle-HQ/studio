#!/usr/bin/env node
// Architect Andy receipt validator (scaffold: signatures only, no behaviour yet).
// Ported from Ocelle-HQ/ocelle-components tooling/speckit/bin/architecture-evidence.mjs at
// 53196e3f0c44a02e12defddb05e8a98fc4751522; the adapted version follows in the implementation commit.
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const missing = () => { throw new Error('not implemented'); };

export function architectureDigest(_bytes) { return missing(); }
export function architectureJson(_bytes) { return missing(); }
export function architectureReview(_bytes, _expected, _sameContent) { return missing(); }
export function sameArchitectureContent(_git, _feature, _a, _b) { return missing(); }
export function architectureApplies(_root, _feature) { return missing(); }
export function architectureDecision(_bytes, _expected) { return missing(); }

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.stderr.write('architecture-evidence: not implemented\n');
  process.exitCode = 2;
}
