// The FR-012 old-name check (specs/005-rust-crate-rename, research R4). Scaffold: the exports with no behaviour.
// Node built-ins only.

export const CHECKED = Object.freeze([]);
export const ALLOWED = Object.freeze([]);
export const EXCLUDED = Object.freeze([]);

export function crateNameFindings(file, text) {
  void file;
  void text;
  return [];
}
