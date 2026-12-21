// Security age exceptions: the offline policy (specs/003-security-age-exceptions, data-model.md).
// Node built-ins only; nothing here imports `yaml`. Scaffold: signatures only.

const notImplemented = (name) => {
  throw new Error(`${name}: not implemented`);
};

/** SemVer 2.0 parts of an exact version, or null. */
export function parseSemver(_version) { return notImplemented('parseSemver'); }

/** True for one exact semver version (no range, tag, `||` or `v` prefix). */
export function isExactVersion(_version) { return notImplemented('isExactVersion'); }

/** SemVer 2.0 precedence: -1, 0 or 1. Build metadata is ignored. */
export function compareSemver(_a, _b) { return notImplemented('compareSemver'); }

/** OSV range events sorted in semver order (`introduced: "0"` lowest; at one version, `introduced` first). */
export function sortEvents(_events) { return notImplemented('sortEvents'); }

/** The affected intervals of one range, built from its sorted events. */
export function rangeIntervals(_events) { return notImplemented('rangeIntervals'); }

/** Whether `version` satisfies an npm range or a Cargo requirement; throws "unsupported requirement". */
export function satisfies(_version, _requirement, _ecosystem) { return notImplemented('satisfies'); }

/** null when `version` is a patched version over `affected`, else 'not a fix' or 'unsupported range'. */
export function patchedDefect(_version, _affected) { return notImplemented('patchedDefect'); }

/** null when `fixes` is an interval of `affected` that patches `version`, else 'fixes mismatch'. */
export function fixesDefect(_fixes, _version, _affected) { return notImplemented('fixesDefect'); }

/** Effective expiry (ms) of an entry among `entries` (research R-14). */
export function effectiveExpiry(_entry, _entries) { return notImplemented('effectiveExpiry'); }

/** The derived pnpm `minimumReleaseAgeExclude` items of the npm entries. */
export function exclusionItems(_entries) { return notImplemented('exclusionItems'); }

/** Offline validation of the exceptions file text (null when missing). Returns {entries, findings, valid}. */
export function validateEntries(_file, _lockfiles, _now) { return notImplemented('validateEntries'); }
