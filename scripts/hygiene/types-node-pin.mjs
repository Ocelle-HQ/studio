// The @types/node pin policy of the op-001 regression guard (ops/016-types-node-major-guard, triage 023): the root
// package.json pins @types/node to an exact TYPES_NODE_MAJOR.y.z version. Any minor or patch within the major passes;
// other majors, ranges, tags, partial versions, prerelease or build suffixes and leading zeros fail. The major is fixed
// at 22 by operator decision and is not read from engines.node: the pull request that moves engines.node to a newer
// major and lifts the Dependabot @types/node semver-major ignore (docs/ci.md) moves this constant too.
// Used by dependabot-ignores.test.mjs only; not a hygiene rule. No I/O, no import.

export const TYPES_NODE_MAJOR = 22;

const EXACT = new RegExp(`^${TYPES_NODE_MAJOR}\\.(0|[1-9][0-9]*)\\.(0|[1-9][0-9]*)$`);

// True only for a string that is an exact TYPES_NODE_MAJOR.y.z version; false for anything else.
export function typesNodePinAllowed(spec) {
  return typeof spec === 'string' && EXACT.test(spec);
}
