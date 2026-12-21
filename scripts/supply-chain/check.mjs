#!/usr/bin/env node
// The supply-chain gate and the exception helpers (specs/003-security-age-exceptions, contracts/cli.md). Phase 2
// scaffold: signatures without behaviour.
//
//   node scripts/supply-chain/check.mjs [--online] [--now <RFC 3339>]
//   node scripts/supply-chain/check.mjs add <npm|cargo> <package> <version> <advisory> --reason <text> [--now ...]
//   node scripts/supply-chain/check.mjs add-linked <npm|cargo> <package> <version> --parent <package>@<version> --reason <text>
//   node scripts/supply-chain/check.mjs prune [--now ...]
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Run the command `argv`; resolves to the exit code (0 pass, 1 refused, 2 could not verify or usage).
 * deps: {root, fetch, now, stdout, stderr, summaryPath, timers, requestTimeoutMs, deadlineMs}, all optional.
 */
export async function main(argv, deps = {}) {
  void deps;
  throw new Error(`not implemented: check.mjs ${argv.join(' ')}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = await main(process.argv.slice(2));
}
