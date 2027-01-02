// FR-020 (analysis C9): the Spec Kit structs in studio-core are serialization only. crates/studio-core/src/spec_kit.rs
// names no file, process or network access: no std::fs, std::io, tokio::fs, std::process or std::net, whether as a
// path or inside a grouped `use`. The file is read inside the test, never at module top level, so a missing file is an
// assertion failure, not a load error.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../contract/common.mjs';

const FILE = 'crates/studio-core/src/spec_kit.rs';

const FORBIDDEN = [
  { name: 'std::fs', re: /\bstd\s*::\s*fs\b/ },
  { name: 'std::io', re: /\bstd\s*::\s*io\b/ },
  { name: 'std::process', re: /\bstd\s*::\s*process\b/ },
  { name: 'std::net', re: /\bstd\s*::\s*net\b/ },
  { name: 'tokio::fs', re: /\btokio\s*::\s*fs\b/ },
  { name: 'std::{fs, io, process, net}', re: /\bstd\s*::\s*\{[^}]*\b(?:fs|io|process|net)\b/ },
  { name: 'tokio::{fs}', re: /\btokio\s*::\s*\{[^}]*\bfs\b/ },
];

/** The forbidden uses in a Rust source text, each with its 1-based line (a grouped `use` is named by its first line). */
function forbiddenUses(text) {
  const found = [];
  for (const { name, re } of FORBIDDEN) {
    const global = new RegExp(re.source, 'g');
    for (const m of text.matchAll(global)) {
      found.push(`${name} at line ${text.slice(0, m.index).split('\n').length}`);
    }
  }
  return found;
}

test('the scanner finds each forbidden use and passes serde-only source', () => {
  assert.deepEqual(forbiddenUses('use serde::{Deserialize, Serialize};\npub struct A {}\n'), []);
  assert.deepEqual(forbiddenUses('fn f() { std::fs::read("x"); }'), ['std::fs at line 1']);
  assert.deepEqual(forbiddenUses('\nuse std::io::Read;'), ['std::io at line 2']);
  assert.deepEqual(forbiddenUses('use std::process::Command;'), ['std::process at line 1']);
  assert.deepEqual(forbiddenUses('use std::net::TcpStream;'), ['std::net at line 1']);
  assert.deepEqual(forbiddenUses('use tokio::fs;'), ['tokio::fs at line 1']);
  assert.deepEqual(forbiddenUses('use std::{\n  collections::BTreeMap,\n  fs,\n};'), ['std::{fs, io, process, net} at line 1']);
  assert.deepEqual(forbiddenUses('use tokio::{fs, sync};'), ['tokio::{fs} at line 1']);
});

test(`${FILE} uses no file, process or network access`, () => {
  const path = join(ROOT, FILE);
  assert.ok(existsSync(path), `${FILE} is missing`);
  assert.deepEqual(forbiddenUses(readFileSync(path, 'utf8')), [], `${FILE} must stay serialization only (FR-020)`);
});
