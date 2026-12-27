#!/usr/bin/env bash
# Installs the pinned Spec Kit into this repository and (re)renders the Studio extensions and workflows from their
# canonical sources in tooling/speckit/. The generated copies (.specify/, .claude/skills/speckit-*) are committed, so a
# fresh clone runs the flow without the CLI; run this only to upgrade Spec Kit or after editing tooling/speckit/.
#
#   bash tooling/speckit/install.sh            # needs uv (uvx) and network access to github.com
#
# The version comes from tooling/speckit/VERSION; the source is the commit in tooling/speckit/COMMIT, checked to be
# what the upstream tag v<VERSION> points at, never a moving branch, a tag alone or a package index. Its Python
# dependencies are held to tooling/speckit/constraints.txt (exact versions). To upgrade: set VERSION, set COMMIT to
# the tag's commit (`git ls-remote https://github.com/github/spec-kit 'refs/tags/v<VERSION>^{}'`), regenerate
# constraints.txt from the new environment, run this script, and review the diff. Afterwards run `node tooling/speckit/bin/sync-check.mjs` and commit the result.
set -euo pipefail
root=$(git rev-parse --show-toplevel); cd "$root"
ver=$(tr -d '[:space:]' < tooling/speckit/VERSION)
[[ "$ver" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || { echo "install: tooling/speckit/VERSION must be x.y.z" >&2; exit 2; }
command -v uvx >/dev/null || { echo "install: uvx not found (install uv: https://docs.astral.sh/uv/)" >&2; exit 1; }
commit=$(tr -d '[:space:]' < tooling/speckit/COMMIT)
[[ "$commit" =~ ^[0-9a-f]{40}$ ]] || { echo "install: tooling/speckit/COMMIT must be a full commit sha" >&2; exit 2; }
tagged=$(git ls-remote https://github.com/github/spec-kit "refs/tags/v$ver^{}" | cut -f1)
[[ "$tagged" == "$commit" ]] || { echo "install: tag v$ver points at '${tagged:-nothing}', COMMIT is $commit" >&2; exit 1; }
specify() {
  uvx --quiet --constraints tooling/speckit/constraints.txt \
    --from "git+https://github.com/github/spec-kit@$commit" specify "$@"
}

# Keep the Studio constitution: init would replace it with the template.
keep=$(mktemp); trap 'rm -f "$keep"' EXIT
[[ -f .specify/memory/constitution.md ]] && cp .specify/memory/constitution.md "$keep"

specify init --here --force --non-interactive --integration claude --script sh
[[ -s "$keep" ]] && cp "$keep" .specify/memory/constitution.md

for ext in triage squad story; do
  specify extension remove "$ext" --force >/dev/null 2>&1 || true
  specify extension add --dev "tooling/speckit/extensions/$ext"
done
for wf in studio-triage studio-sdd studio-spec-check studio-plan-squad studio-implement studio-story; do
  specify workflow remove "$wf" >/dev/null 2>&1 || true
  specify workflow add --dev "tooling/speckit/workflows/$wf"
done
# Spec Kit's sample workflow is not part of the Studio flow.
specify workflow remove speckit >/dev/null 2>&1 || true
# Removing an extension backs up its config (the canonical source already holds it); the lock is transient.
rm -rf .specify/extensions/.backup .specify/.workflow-install.lock

# Keep the committed bookkeeping when only its install timestamps changed, so a reinstall without changes is no diff.
for f in .specify/extensions/.registry .specify/integrations/claude.manifest.json \
         .specify/integrations/speckit.manifest.json .specify/workflows/workflow-registry.json; do
  git cat-file -e "HEAD:$f" 2>/dev/null || continue
  # Same JSON once every installed_at/updated_at key is dropped: restore the committed file. Any other difference,
  # even on a line that also holds a timestamp, keeps the new file.
  if git show "HEAD:$f" | node -e '
    const fs = require("node:fs");
    const strip = (v) => Array.isArray(v) ? v.map(strip) : v && typeof v === "object"
      ? Object.fromEntries(Object.entries(v).filter(([k]) => k !== "installed_at" && k !== "updated_at").map(([k, x]) => [k, strip(x)]))
      : v;
    const a = JSON.stringify(strip(JSON.parse(fs.readFileSync(0, "utf8"))));
    const b = JSON.stringify(strip(JSON.parse(fs.readFileSync(process.argv[1], "utf8"))));
    process.exit(a === b ? 0 : 1);' "$f"; then
    git checkout -q -- "$f"
  fi
done

node tooling/speckit/bin/sync-check.mjs
