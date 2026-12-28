#!/usr/bin/env bash
# Studio's setup command for the story extension (story-config.yml setup_command), run once in each fresh worktree
# before the tests, from the worktree's root (plan D2, FR-006). Any failure is exit 2, which story_run_tests_at maps
# to an unusable run.
#   1. When pnpm-lock.yaml exists: the root package.json's packageManager and devEngines.packageManager, when
#      present, must each name pnpm at STORY_PNPM_VERSION (the main checkout's `pnpm --version`, which
#      story_run_tests_at exports; a hand run takes it from the main checkout of this worktree). Another version, or
#      another package manager, is exit 2 with "pnpm <version> not available offline" before pnpm starts: pnpm would
#      otherwise fetch and run the version the commit names (research R-02).
#   2. pnpm install --frozen-lockfile --offline --ignore-scripts --ignore-pnpmfile --trust-lockfile
#      --reporter=append-only, with the main checkout's resolved pnpm binary and version switching off
#      (npm_config_manage_package_manager_versions, the form pnpm 11.18 honours; reviews/phase-1/measurements.md
#      of specs/014, "R-02"). Offline from the shared
#      store, no network fallback: a store miss fails with the package named (ERR_PNPM_NO_OFFLINE_TARBALL or
#      ERR_PNPM_NO_OFFLINE_META). --ignore-scripts: no lifecycle script of the root or a workspace package runs.
#      --ignore-pnpmfile: no pnpmfile of the run commit (.pnpmfile.mjs or another) runs.
#      --trust-lockfile: pnpm 11 otherwise re-verifies every lockfile entry against its supply-chain policy over the
#      network even with --offline (a store miss then asks the registry, or hangs without one); offline, only
#      packages already in the store are linked.
#   3. Restore the run commit's manifests and lockfile when the flow overlaid HEAD's for the install (D3): each file
#      in STORY_TEST_SETUP_OVERLAY (newline-separated, worktree-relative) goes back to the run commit's version, and is
#      deleted when the run commit does not have it. The tests then run with HEAD's node_modules and the run commit's
#      manifests, so a test of a manifest field (exports, main) still sees the code before the phase.
#   4. When Cargo.toml exists: cargo fetch --locked --quiet.
set -uo pipefail
log() { printf 'story-setup: %s\n' "$*"; }
fail() { log "$*"; exit 2; }

# The main checkout of this worktree (the directory that holds the common git dir), or the current directory.
main_checkout() {
  local common
  common=$(git rev-parse --path-format=absolute --git-common-dir 2>/dev/null) || { pwd; return; }
  [[ "$common" == */.git ]] && { printf '%s' "${common%/.git}"; return; }
  pwd
}

# Every pnpm the root package.json asks for, one "name@version" per line ("-" when a field is not a pnpm spec).
wanted_package_managers() {
  node -e '
    const fs = require("node:fs");
    let pkg;
    try { pkg = JSON.parse(fs.readFileSync("package.json", "utf8")); } catch { process.exit(0); }
    const out = [];
    if (typeof pkg.packageManager === "string") out.push(pkg.packageManager.split("+")[0]);
    else if (pkg.packageManager !== undefined) out.push("-");
    const dev = pkg.devEngines?.packageManager;
    for (const e of dev === undefined ? [] : Array.isArray(dev) ? dev : [dev]) {
      out.push(e && typeof e === "object" && typeof e.name === "string" ? `${e.name}@${e.version ?? ""}` : "-");
    }
    process.stdout.write(out.map((l) => `${l}\n`).join(""));
  '
}

# The pnpm binary the main checkout runs for version $1: a scratch project that names that version resolves it the
# way pnpm does in the main checkout (the tools cache entry, or pnpm itself when it already is that version), and its
# script prints the pnpm first on its PATH. Nothing is installed and no dependency check runs.
resolve_pnpm() {
  local want="$1" scratch bin
  scratch=$(mktemp -d) || return 1
  printf '{"private":true,"packageManager":"pnpm@%s","scripts":{"story-pnpm-bin":"command -v pnpm"}}\n' "$want" > "$scratch/package.json"
  bin=$(cd "$scratch" && pnpm --config.verify-deps-before-run=false run --silent story-pnpm-bin 2>/dev/null | tail -n 1)
  rm -rf "$scratch"
  [[ -n "$bin" && -x "$bin" ]] || return 1
  printf '%s' "$bin"
}

# D3: restore the run commit's manifests and lockfile after an install with HEAD's (the worktree's HEAD is the run
# commit). A path that is absolute or climbs out of the worktree is refused.
restore_manifests() {
  local f
  while IFS= read -r f; do
    [[ -n "$f" ]] || continue
    case "/$f/" in
      //*|*/../*|*/./*) log "refusing setup overlay path '$f' (not worktree-relative)"; return 1 ;;
    esac
    if git cat-file -e "HEAD:$f" 2>/dev/null; then
      git checkout --quiet HEAD -- "$f" || return 1
    else
      git rm -q -f --ignore-unmatch -- "$f" >/dev/null || return 1
      rm -f -- "$f"
    fi
    log "restored the run commit's $f after the install"
  done <<< "${STORY_TEST_SETUP_OVERLAY:-}"
}

if [[ -f pnpm-lock.yaml ]]; then
  want=${STORY_PNPM_VERSION:-}
  if [[ -z "$want" ]]; then
    want=$(cd "$(main_checkout)" && pnpm --version 2>/dev/null) || want=""
    [[ -n "$want" ]] || fail "pnpm is not available: cannot install the Node dependencies"
  fi
  wanted=$(wanted_package_managers) || fail "package.json could not be read"
  while IFS= read -r spec; do
    [[ -n "$spec" ]] || continue
    if [[ "$spec" != "pnpm@$want" ]]; then
      version=${spec#*@}
      [[ "$spec" == pnpm@* && -n "$version" ]] || version="$spec"
      fail "pnpm ${version} not available offline (package.json asks for ${spec}; the main checkout runs pnpm ${want})"
    fi
  done <<< "$wanted"
  pnpm_bin=$(resolve_pnpm "$want") || fail "pnpm ${want} not available offline (the main checkout's pnpm could not be resolved)"
  got=$(cd / && npm_config_manage_package_manager_versions=false "$pnpm_bin" --version 2>/dev/null)
  [[ "$got" == "$want" ]] || fail "pnpm ${want} not available offline (resolved ${pnpm_bin##*/} reports '${got}')"
  npm_config_manage_package_manager_versions=false "$pnpm_bin" install --frozen-lockfile --offline --ignore-scripts \
    --ignore-pnpmfile --trust-lockfile --reporter=append-only || fail "pnpm install failed (offline, from the shared store; see the package named above)"
fi
restore_manifests || fail "restoring the run commit's manifests failed"

if [[ -f Cargo.toml ]]; then
  cargo fetch --locked --quiet || fail "cargo fetch --locked failed"
fi
exit 0
