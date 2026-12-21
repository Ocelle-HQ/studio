// pnpm-workspace.yaml agreement and age-override checks for security age exceptions (research R-08, R-13).
// Node built-ins only; nothing here imports `yaml`: callers pass the parsed workspace. Scaffold: signatures only.

const notImplemented = (name) => {
  throw new Error(`${name}: not implemented`);
};

/** `editExclusions` refuses a pnpm-workspace.yaml it cannot edit safely; the CLI exits 1. */
export class EditRefusal extends Error {
  constructor(message) {
    super(message);
    this.exitCode = 1;
  }
}

/** Split a `minimumReleaseAgeExclude` item as pnpm 11.18.0 does: {name, versions} (versions null for a bare name). */
export function splitExclusionItem(_item) { return notImplemented('splitExclusionItem'); }

/** `exclusion` and `age override` findings for the parsed pnpm-workspace.yaml against the entries. */
export function checkWorkspaceAgreement(_parsedWorkspace, _entries) { return notImplemented('checkWorkspaceAgreement'); }

/** `age override` findings for age settings outside pnpm-workspace.yaml; files: [{file, text}]. */
export function checkAgeOverrides(_files) { return notImplemented('checkAgeOverrides'); }

/** Replace, insert or remove the `minimumReleaseAgeExclude` block; throws EditRefusal on another shape. */
export function editExclusions(_workspaceText, _items) { return notImplemented('editExclusions'); }
