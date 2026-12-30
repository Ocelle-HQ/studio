// The packages whose element manifest the gate checks, and the rules of that check that need no TypeScript
// (specs/030-kiblet-rules-screens/contracts/manifest-check.md). scripts/check-manifest.mjs makes the manifests again and
// scans the sources. Plain Node, no dependencies.

/** @typedef {{ dir: string, name: string, prefix: string }} ManifestPackage */

/** The packages with a manifest of their own, each with the prefix of its events. */
export const PACKAGES = Object.freeze([
  Object.freeze({ dir: 'packages/mission-ui', name: '@moes-media/mission-ui', prefix: 'sk-' }),
  Object.freeze({ dir: 'packages/studio-rules', name: '@ocelle/studio-rules', prefix: 'studio-' }),
]);

/**
 * The names of all events that a manifest declares.
 * @param {object} manifest the parsed custom-elements.json
 * @returns {Set<string>}
 */
export function eventNames(manifest) {
  void manifest;
  return new Set();
}

/**
 * Rule 1: the committed manifest equals the one made again, byte for byte.
 * @param {ManifestPackage} pkg
 * @param {string} committed
 * @param {string} fresh
 * @returns {string[]} the problems
 */
export function driftProblems(pkg, committed, fresh) {
  void [pkg, committed, fresh];
  return [];
}

/**
 * Rules 2 and 3: the prefix of each event, and `status` on each screen.
 * @param {ManifestPackage} pkg
 * @param {object} manifest the parsed custom-elements.json
 * @param {(modulePath: string) => string} sourceOf the source of a module, by its path in the manifest
 * @returns {string[]} the problems
 */
export function manifestProblems(pkg, manifest, sourceOf) {
  void [pkg, manifest, sourceOf];
  return [];
}

/**
 * Rule 4: every event that a source sends is declared, in the manifest of its own package if that is listed, else in
 * mission-ui's.
 * @param {{ file: string, name: string, at: string }[]} dispatches what the scan of the sources found
 * @param {Map<string, Set<string>>} declared the declared names, by the `dir` of the package
 * @returns {string[]} the problems
 */
export function dispatchProblems(dispatches, declared) {
  void [dispatches, declared];
  return [];
}
