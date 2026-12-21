#!/usr/bin/env node
// The one place the implementer profile for a phase is chosen. /ocelle-run (step 4) and /ocelle-land delegate
// "implement phase N" and "fix phase N" to the profile this prints, never to one they pick themselves.
//
//   node tooling/speckit/bin/route-implementer.mjs <phase>   ->  {"phase":"N","profile":"implementer-ivan","rule":"default"}
//
// #52 (operator decision: stack-specialist implementers rust-randy, lit-lilly and svelte-sven, with implementer-ivan
// as the default) replaces the rule below with routing on the phase's files; until then every phase goes to
// implementer-ivan. Exit codes: 0 routed, 1 the chosen profile has no .claude/agents file, 2 usage.
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const DEFAULT_PROFILE = 'implementer-ivan';

export function route(phase) {
  return { phase, profile: DEFAULT_PROFILE, rule: 'default' };
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  const [phase, ...rest] = process.argv.slice(2);
  if (!/^[1-9][0-9]*$/.test(phase ?? '') || rest.length > 0) {
    console.error('usage: node tooling/speckit/bin/route-implementer.mjs <phase>');
    process.exit(2);
  }
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
  const r = route(phase);
  if (!existsSync(join(root, '.claude/agents', `${r.profile}.md`))) {
    console.error(`route-implementer: profile ${r.profile} has no .claude/agents/${r.profile}.md`);
    process.exit(1);
  }
  console.log(JSON.stringify(r));
}
