// Licence field rule (specs/010-community-files-and-licence-check, FR-001, research R1): every first-party manifest
// declares exactly Apache-2.0. First-party: a `package.json` or `Cargo.toml` in the gate's file list whose path does
// not start with `vendor/ocelle/` (a prefix from the repository root, so `vendor/other/` and a nested `vendor/` are
// checked). A `package.yaml` or `package.json5` is always a finding, since this rule reads only `package.json`. A
// crate may inherit the workspace licence (`license.workspace = true` or `license = { workspace = true }`) when the
// root `[workspace.package]` licence is Apache-2.0. TOML is read with the line reader of cargo-pins.mjs; a construct it
// cannot read safely is a finding, never a pass. A message never carries raw manifest text: a value is JSON-escaped,
// further escaped to printable ASCII and cut to 40 characters, so it is one line and cannot start a workflow command.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { inlineFields, logicalLines, parseHeader, unquote } from './cargo-pins.mjs';
import { VENDOR_DIR } from '../vendor/integrity.mjs';

const RULE = 'licence-field';
const LICENCE = 'Apache-2.0';
const NAMES = new Set(['package.json', 'Cargo.toml', 'package.yaml', 'package.json5']);
const MAX = 40;

const finding = (file, line, message) => ({ rule: RULE, file, line, message });

class Unsafe extends Error {}
const unsafe = (construct) => { throw new Unsafe(construct); };

/** An untrusted value as one printable-ASCII line of at most 40 characters (`...` appended when cut). */
export function showValue(value) {
  const text = JSON.stringify(value).replace(/[^\x20-\x7e]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);
  return text.length > MAX ? `${text.slice(0, MAX)}...` : text;
}

const valueMessage = (value) => `license is ${showValue(value)}, not ${LICENCE}`;

/** The message for a JSON licence value, or null when it is exactly Apache-2.0. */
function judgeJson(value) {
  if (value === undefined) return 'license is missing';
  if (typeof value !== 'string') return 'license is not a string';
  return value === LICENCE ? null : valueMessage(value);
}

function checkPackageJson(file, text) {
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    return [finding(file, 0, 'cannot read the licence safely: not valid JSON')];
  }
  const own = json !== null && typeof json === 'object' && !Array.isArray(json) && Object.hasOwn(json, 'license');
  const message = judgeJson(own ? json.license : undefined);
  if (!message) return [];
  const at = text.split(/\r?\n/).findIndex((l) => /^\s*"license"\s*:/.test(l));
  return [finding(file, at + 1, message)];
}

/** A `key = value` logical line: the key's dotted parts (split by the header parser) and the raw value, or null. */
function keyValue(line) {
  let quote = null;
  for (let i = 0; i < line.length; i += 1) {
    const c = line[i];
    if (quote) {
      if (c === '\\' && quote === '"') i += 1;
      else if (c === quote) quote = null;
    } else if (c === '"' || c === "'") quote = c;
    else if (c === '=') {
      const key = line.slice(0, i).trim();
      const header = key ? parseHeader(`[${key}]`) : null;
      return header && !header.array ? { parts: header.parts, value: line.slice(i + 1).trim() } : null;
    }
  }
  return null;
}

const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
const startsWith = (a, prefix) => prefix.every((x, i) => a[i] === x);
const PKG = ['package'];
const WS_PKG = ['workspace', 'package'];
const BASIC = /^"(?:[^"\\]|\\.)*"$/;
const LITERAL = /^'[^']*'$/;

/** A key path where a `license` key could be meant as the crate's or the workspace's licence. */
function licenceScope(path) {
  if (path.length === 1) return true; // a top-level key
  if (path[0] === 'package' || path[0] === 'workspace') return path[1] !== 'metadata' && path[2] !== 'metadata';
  return false;
}

/**
 * The licence entries of one Cargo.toml: `{ pkg, ws }`, each null when its table is absent, else `{ entry }` where
 * entry is null (no licence key) or `{ form: 'value' | 'dotted-workspace', value, line }`. Throws Unsafe, naming the
 * construct, for anything the line reader cannot read safely.
 */
function readCargo(text) {
  if (/"""|'''/.test(text)) unsafe('a multi-line string');
  let table = [];
  let pkg = null;
  let ws = null;
  for (const { line, no } of logicalLines(text)) {
    if (line.startsWith('[')) {
      const header = parseHeader(line);
      if (!header) unsafe('an unparsed table header');
      const { parts } = header;
      if (parts.some((p) => p.includes('\\'))) unsafe('an escaped key');
      if (header.array) {
        if (same(parts, PKG) || same(parts, WS_PKG)) unsafe(`an array of [${parts.join('.')}] tables`);
        table = ['[[]]', ...parts];
      } else if (same(parts, PKG)) {
        if (pkg) unsafe('a repeated [package] table');
        pkg = { entry: null };
        table = parts;
      } else if (same(parts, WS_PKG)) {
        if (ws) unsafe('a repeated [workspace.package] table');
        ws = { entry: null };
        table = parts;
      } else if (startsWith(parts, [...PKG, 'license']) || startsWith(parts, [...WS_PKG, 'license'])) {
        unsafe('a license key that cannot be placed in a table');
      } else table = parts;
      continue;
    }
    const kv = keyValue(line);
    if (!kv) {
      if (table.length === 0 || licenceScope([...table, '_'])) unsafe('an unparsed line');
      continue;
    }
    if (kv.parts.some((p) => p.includes('\\'))) unsafe('an escaped key');
    const path = [...table, ...kv.parts];
    const [first] = kv.parts;
    if (same(table, PKG) && first === 'license') {
      if (pkg.entry) unsafe('a second license key in one table');
      if (kv.parts.length === 1) pkg.entry = { form: 'value', value: kv.value, line: no };
      else if (kv.parts.length === 2 && kv.parts[1] === 'workspace') pkg.entry = { form: 'dotted-workspace', value: kv.value, line: no };
      else unsafe('a license key that cannot be placed in a table');
    } else if (same(table, WS_PKG) && first === 'license') {
      if (ws.entry) unsafe('a second license key in one table');
      if (kv.parts.length !== 1) unsafe('a license key that cannot be placed in a table');
      ws.entry = { form: 'value', value: kv.value, line: no };
    } else if (licenceScope(path) && (kv.parts.includes('license') || (kv.value.startsWith('{') && /\blicense\b/.test(kv.value)))) {
      unsafe('a license key that cannot be placed in a table');
    }
  }
  return { pkg, ws };
}

/** The message for a TOML licence value written in place, or null when it is exactly "Apache-2.0". */
function judgeTomlValue(raw) {
  const value = raw.trim();
  if (!BASIC.test(value) && !LITERAL.test(value)) return 'license is not a string';
  const text = unquote(value);
  return text === LICENCE ? null : valueMessage(text);
}

/** True when an inline table is exactly `{ workspace = true }`. */
const inheritsInline = (value) => /^\{[^=]*=[^=]*\}$/.test(value.trim()) && inlineFields(value).workspace;

function checkCargoToml(file, text, workspaceLicence) {
  let parsed;
  try {
    parsed = readCargo(text);
  } catch (e) {
    if (e instanceof Unsafe) return [finding(file, 0, `cannot read the licence safely: ${e.message}`)];
    throw e;
  }
  const { pkg, ws } = parsed;
  if (!pkg && !ws) return [finding(file, 0, 'license is missing')];
  const out = [];
  if (ws) {
    const message = ws.entry ? judgeTomlValue(ws.entry.value) : 'license is missing';
    if (message) out.push(finding(file, ws.entry?.line ?? 0, message));
  }
  if (pkg) {
    const { entry } = pkg;
    let message = null;
    let inherits = false;
    if (!entry) message = 'license is missing';
    else if (entry.form === 'dotted-workspace') {
      if (entry.value === 'true') inherits = true;
      else message = 'license.workspace is not true';
    } else if (entry.value.startsWith('{')) {
      if (inheritsInline(entry.value)) inherits = true;
      else message = 'license is not a string';
    } else message = judgeTomlValue(entry.value);
    if (inherits) {
      // A root crate inherits from its own [workspace.package]; a member from the root Cargo.toml's.
      const ok = ws ? Boolean(ws.entry) && judgeTomlValue(ws.entry.value) === null : workspaceLicence;
      if (!ok) message = `license is inherited, and the workspace licence is not ${LICENCE}`;
    }
    if (message) out.push(finding(file, entry?.line ?? 0, message));
  }
  return out;
}

/** True when the root Cargo.toml's `[workspace.package]` licence is exactly Apache-2.0 and read safely. */
function rootWorkspaceLicence(root, files) {
  if (!files.includes('Cargo.toml') || !existsSync(join(root, 'Cargo.toml'))) return false;
  try {
    const { ws } = readCargo(readFileSync(join(root, 'Cargo.toml'), 'utf8'));
    return Boolean(ws?.entry) && judgeTomlValue(ws.entry.value) === null;
  } catch {
    return false;
  }
}

/** The `licence-field` findings of the first-party manifests among `files` (repository paths) under `root`. */
export function checkLicences(root, files) {
  const manifests = files.filter((f) => NAMES.has(f.split('/').pop()) && !f.startsWith(`${VENDOR_DIR}/`));
  let workspaceLicence;
  const out = [];
  for (const file of manifests) {
    const name = file.split('/').pop();
    if (name === 'package.yaml' || name === 'package.json5') {
      out.push(finding(file, 0, 'only package.json manifests are allowed'));
      continue;
    }
    const path = join(root, file);
    if (!existsSync(path)) continue; // a tracked file deleted in the working tree has no licence to read
    let text;
    try {
      text = readFileSync(path, 'utf8');
    } catch {
      out.push(finding(file, 0, 'cannot read the licence safely: the file cannot be read'));
      continue;
    }
    if (name === 'package.json') out.push(...checkPackageJson(file, text));
    else {
      workspaceLicence ??= rootWorkspaceLicence(root, files);
      out.push(...checkCargoToml(file, text, workspaceLicence));
    }
  }
  return out;
}
