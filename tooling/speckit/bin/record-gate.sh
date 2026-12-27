#!/usr/bin/env bash
# Records an operator decision at a gate of the flow and commits it alone.
# Usage: record-gate.sh [--approvals docs/governance/<name>-approvals.md] <gate> <choice> [note]
#   gate    lower-case words with hyphens (op, spec, plan, tasks, feature, fold-phase-2, land, ...)
#   choice  the option the operator chose (approve, reject, accept, more-rounds, decided, ...)
# Appends a row to <current feature>/approvals.md: time, gate, choice, operator, HEAD, note. The operator id comes from
# STUDIO_OPERATOR or `git config studio.operator`, never git's user.name; without one the script refuses. The
# orchestrator runs it only right after the operator answered; .claude/settings.json makes every call ask the human.
# --approvals <file>: a gate that concerns no feature (the scorecard gate) writes its row to that file instead,
# created with the same header on first use, and commits only it. The file must match
# docs/governance/<name>-approvals.md (lower-case words joined by hyphens); the current feature is not looked up.
#
# Gate tasks (plan D5): every choice except reject first needs a clean, current, committed post-task architecture
# receipt (architecture-evidence.mjs execution-status, the validator architecture-check.sh runs, for this feature);
# a feature without Architect Andy passes that check unchanged. Otherwise the decision is refused (exit 2).
#
# Usage: record-gate.sh architecture <stage> <K> <ARCH-id>=<overrule|remediate>[,...] [note]   (plan D11)
#   stage   execution, phase-N or landing; K is the number of the receipt <feature>/reviews/<stage>/architecture-K.json
# Writes the operator architecture decision record <feature>/reviews/<stage>/architecture-K-decision.md (one per
# receipt) and commits it alone as "docs(gate): architecture <stage> <K> by the operator". It refuses (exit 2) a
# receipt K that is missing, uncommitted or invalid, an existing record, an id that is not a blocking finding of K or
# is named twice, an operator-routed finding of K left undecided, and a note that redact-sandbox-paths.sh would change.
# Prints {"feature","file","overruled":[...],"remediate":[...]}; the operator id appears only in the record.
set -euo pipefail
approvals=""
if [[ "${1:-}" == --approvals ]]; then
  approvals=${2-}
  [[ "$approvals" =~ ^docs/governance/[a-z0-9]+(-[a-z0-9]+)*-approvals\.md$ ]] || { echo "record-gate: --approvals must name docs/governance/<name>-approvals.md" >&2; exit 2; }
  shift 2
fi
here=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
gate=${1:-}
refuse() { echo "record-gate: $1" >&2; exit 2; }
if [[ "$gate" == architecture ]]; then
  [[ -z "$approvals" ]] || refuse "--approvals does not apply to the architecture gate"
  stage=${2:-}; k=${3:-}; ids=${4:-}; note=${5:-}
  [[ "$stage" =~ ^(execution|phase-[1-9][0-9]*|landing)$ ]] || refuse "architecture stage must be execution, phase-N or landing"
  [[ "$k" =~ ^[1-9][0-9]{0,5}$ ]] || refuse "architecture receipt number must be a positive integer"
  [[ "$ids" =~ ^ARCH-[0-9]+=(overrule|remediate)(,ARCH-[0-9]+=(overrule|remediate))*$ ]] \
    || refuse "decisions must be <ARCH-id>=<overrule|remediate>[,...]"
  (( $# <= 5 )) || refuse "too many arguments"
else
  choice=${2:-}; note=${3:-}
  [[ "$gate" =~ ^[a-z0-9]+(-[a-z0-9]+)*$ && ${#gate} -le 40 ]] || { echo "record-gate: gate must be lower-case words joined by hyphens" >&2; exit 2; }
  [[ "$choice" =~ ^[a-z]+(-[a-z]+)*$ && ${#choice} -le 24 ]] || { echo "record-gate: choice must be lower-case words joined by hyphens" >&2; exit 2; }
fi
[[ ${#note} -le 200 && "$note" != *'|'* && "$note" != *$'\n'* ]] || { echo "record-gate: note must be one line, at most 200 characters, without |" >&2; exit 2; }
who=${STUDIO_OPERATOR:-$(git config studio.operator || true)}
[[ "$who" =~ ^[A-Za-z0-9._-]{1,64}$ ]] || { echo "set the operator id: git config studio.operator <id> (or STUDIO_OPERATOR)" >&2; exit 1; }
root=$(git rev-parse --show-toplevel); cd "$root"
if [[ -n "$approvals" ]]; then
  f=$approvals; mkdir -p "$(dirname "$f")"
else
  fd=${SPECIFY_FEATURE_DIRECTORY:-$(sed -n 's/.*"feature_directory"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' .specify/feature.json 2>/dev/null)}
  fd=${fd#"$root"/}
  [[ "$fd" =~ ^(specs|ops)/[0-9]{3,}-[a-z0-9]+(-[a-z0-9]+)*$ && -d "$fd" ]] || { echo "record-gate: no current feature (specs/NNN-x or ops/NNN-x)" >&2; exit 1; }

  if [[ "$gate" == architecture ]]; then
    receipt="$fd/reviews/$stage/architecture-$k.json"
    f="$fd/reviews/$stage/architecture-$k-decision.md"
    [[ ! -e "$f" && ! -L "$f" ]] && ! git cat-file -e "HEAD:$f" 2>/dev/null || refuse "$f exists; a receipt has at most one decision record"
    [[ "$(printf '%s' "$note" | "$here/redact-sandbox-paths.sh")" == "$note" ]] || refuse "the note holds a machine path; leave it out"
    # Checks receipt K and the decisions against its findings, before anything is written. The validator's own checks
    # run first: the feature's D3 history (every receipt and decision record added alone, never changed, never deleted;
    # review phase 3 round 1, R1-02), then K's committed, redacted bytes without an operator id, with git and bash from
    # its fixed system locations (R1-08). Then K's format and pin. Prints the receipt's digest, then one
    # "<id>\t<choice>" line per decision, in the given order.
    checked=$(node --input-type=module -e '
      import { existsSync } from "node:fs";
      import { resolve } from "node:path";
      import { pathToFileURL } from "node:url";
      const [feature, receipt, stage, k, ids, validator] = process.argv.slice(1);
      const fail = (m) => { process.stderr.write(`record-gate: ${m}\n`); process.exit(2); };
      const { architectureCommittedReceipt, architectureReceipt, architectureDigest } = await import(pathToFileURL(validator).href);
      const root = process.cwd();
      if (!existsSync(resolve(root, receipt))) fail(`receipt ${receipt} is missing`);
      let bytes;
      try { bytes = architectureCommittedReceipt(root, feature, receipt); } catch (e) { fail(`receipt ${receipt} is refused: ${e.message.split("\n")[0]}`); }
      const expected = stage.startsWith("phase-") ? { stage: "phase", phase: Number(stage.slice(6)) } : { stage };
      let findings;
      try { ({ findings } = architectureReceipt(bytes, { ...expected, round: Number(k) })); } catch (e) { fail(`receipt ${receipt} is invalid: ${e.message}`); }
      const decided = new Map();
      for (const pair of ids.split(",")) {
        const [id, choice] = pair.split("=");
        if (decided.has(id)) fail(`${id} is named twice`);
        if (findings.get(id)?.severity !== "blocking") fail(`${id} is not a blocking finding of ${receipt}`);
        decided.set(id, choice);
      }
      const open = [...findings.values()].filter((f) => f.route === "operator" && !decided.has(f.id)).map((f) => f.id);
      if (open.length) fail(`operator-routed finding(s) of ${receipt} left undecided: ${open.join(", ")}`);
      process.stdout.write(`${architectureDigest(bytes)}\n${[...decided].map(([id, c]) => `${id}\t${c}`).join("\n")}\n`);
    ' "$fd" "$receipt" "$stage" "$k" "$ids" "$here/architecture-evidence.mjs") || exit 2
    digest=$(head -n 1 <<< "$checked")
    [[ "$digest" =~ ^sha256:[0-9a-f]{64}$ ]] || refuse "could not read the digest of $receipt"
    at=$(date -u +%Y-%m-%dT%H:%M:%SZ); at_head=$(git rev-parse HEAD)
    rows=''; overruled=''; remediate=''
    while IFS=$'\t' read -r id c; do
      [[ -n "$id" ]] || continue
      rows+="| $at | $id | $c | human:$who | $at_head | ${note:--} |"$'\n'
      if [[ "$c" == overrule ]]; then overruled+="${overruled:+,}\"$id\""; else remediate+="${remediate:+,}\"$id\""; fi
    done < <(tail -n +2 <<< "$checked")
    mkdir -p "$(dirname "$f")"
    printf '# Operator architecture decision: %s receipt %s\n\nRecorded by tooling/speckit/bin/record-gate.sh\n\nReceipt: `architecture-%s.json` `%s`\n\n| At | Finding | Choice | Operator | HEAD | Note |\n|---|---|---|---|---|---|\n%s' \
      "$stage" "$k" "$k" "$digest" "$rows" > "$f"
    git add -- "$f"
    git commit -q -s -m "docs(gate): architecture $stage $k by the operator" -- "$f"
    printf '{"feature":"%s","file":"%s","overruled":[%s],"remediate":[%s]}\n' "$fd" "$f" "$overruled" "$remediate"
    exit 0
  fi

  if [[ "$gate" == tasks && "$choice" != reject ]]; then
    node "$here/architecture-evidence.mjs" execution-status "$fd" > /dev/null \
      || { echo "record-gate: tasks $choice needs a clean, current, committed post-task architecture receipt (architecture-check.sh execution-status)" >&2; exit 2; }
  fi
  f="$fd/approvals.md"
fi
[[ -f "$f" ]] || printf '# Operator decisions\n\nRecorded by tooling/speckit/bin/record-gate.sh; one row per gate answer.\n\n| At | Gate | Choice | Operator | HEAD | Note |\n|---|---|---|---|---|---|\n' > "$f"
printf '| %s | %s | %s | human:%s | %s | %s |\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$gate" "$choice" "$who" "$(git rev-parse HEAD)" "${note:--}" >> "$f"
git add -- "$f"
git commit -q -s -m "docs(gate): $gate $choice by the operator" -- "$f"
if [[ -n "$approvals" ]]; then
  printf '{"approvals":"%s","gate":"%s","choice":"%s"}\n' "$f" "$gate" "$choice"
else
  printf '{"feature":"%s","gate":"%s","choice":"%s"}\n' "$fd" "$gate" "$choice"
fi
