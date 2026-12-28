#!/usr/bin/env bash
# Evidence-preserving history fold for a mission or op branch (adapted from ocelle-components; see
# docs/development-workflow.md).
# Usage: fold-history.sh <base-sha> <feature-dir> [label]   (feature-dir: specs/NNN-x or ops/NNN-x)
#
# /ocelle-run folds each phase right after its approval: base = the phase's base.sha, label = phase-N. /ocelle-land
# folds only what came after the last phase fold (its own folds), label = landing (the default).
#
# Rewrites <base>..HEAD into a shorter linear history that keeps every commit the red/green evidence needs:
# for each phase, base.sha, scaffold.sha and the scaffold's parent, and each red commit and its parent. Every other
# commit folds forward into the next kept commit. A group never spans two authors. Each new commit takes the exact
# tree, author and date of the last commit of its group; its message is the group's first feat/fix commit's message
# (else the last commit's), with the other subjects listed in its body and the union of the group's trailers (Signed-off-by and the rest).
# The landing start (reviews/landing/start.sha, written by landing-record.mjs start) is kept too, so the landing
# record's last phase still ends at a commit of the folded history.
# Then one commit remaps base.sha, scaffold.sha and red-commits of every phase and reviews/landing/start.sha to the
# new SHAs (a red-commits line keeps any field after its SHA, such as tooling=<tree>) and appends a section
# to <feature>/reviews/history-map.txt (old -> new for every commit of the range that maps to a new one). Review files
# keep the SHAs they were written with; the story scripts compare code by tree, so a fold does not stale them.
#
# Architect Andy (plan D12): every commit that adds an architecture receipt
# (<feature>/reviews/{execution,phase-*,landing}/architecture-*.json) or an operator architecture decision record
# (<feature>/reviews/*/architecture-*-decision.md) is kept with its parent, so it is rebuilt as a group of one: it still
# adds only that file, with its own message (a record keeps "docs(gate): architecture <stage> <K> by the operator").
# After the build each one's changed paths and subject must equal the old commit's (else exit 1, HEAD unchanged).
# Receipts hold no SHA of their own commit, so the remap step does not touch them.
# Labels design-triage, design-spec, design-plan and design-tasks fold one approved
# mission design stage before any implementation evidence exists.
# Its exact tree is preserved, so no remap commit is needed. A design range that adds a receipt or decision record is
# refused (exit 2) before anything is built: a design fold makes one commit of its range.
# Leaves HEAD on the folded history and keeps the old head as refs/studio/prefold/<label>/<branch>. Never pushes.
# Signing: when commit.gpgsign is on, every rebuilt commit is made with `git commit-tree -S`; a rebuilt or
# remap commit without a gpgsig header, or a signing failure, leaves the branch on the old head with no prefold ref.
# A range holding commits reachable from origin/main or main is refused (exit 2) before anything is built.
# Prints {"ok":true|false,"old_head":..,"new_head":..,"commits_before":n,"commits_after":n,"problems":[..]}.
# Exit 0 when ok, 1 when a verification failed (HEAD is reset to the old head), 2 when it could not run.
set -euo pipefail
base=${1:-}; feature=${2:-}; label=${3:-landing}
die() { printf '{"ok":false,"problems":["%s"]}\n' "$1"; exit 2; }
[[ "$base" =~ ^[0-9a-f]{7,64}$ ]] && git cat-file -e "$base^{commit}" 2>/dev/null || die "pr-base must be a commit sha"
[[ "$label" =~ ^[a-z0-9][a-z0-9-]*$ ]] || die "label must be lower-case letters, digits and hyphens"
case "$label" in
  design-triage|design-spec|design-plan|design-tasks) design_stage=${label#design-} ;;
  *) design_stage="" ;;
esac
cd "$(git rev-parse --show-toplevel)"
if [[ -n "$design_stage" ]]; then
  [[ "$feature" =~ ^specs/[0-9]{3,}-[a-z0-9-]+$ ]] || die "design folds require a mission path"
  [[ "$design_stage" == triage || -d "$feature" ]] || die "mission directory is missing"
else
  [[ "$feature" =~ ^(specs|ops)/[0-9]{3,}-[a-z0-9-]+$ && -d "$feature/reviews" ]] || die "feature-dir must be specs/NNN-x or ops/NNN-x and hold reviews/"
fi
[[ -z "$(git status --porcelain)" ]] || die "working tree not clean"
branch=$(git symbolic-ref --short HEAD 2>/dev/null) || die "HEAD is detached"
old_head=$(git rev-parse HEAD)
base=$(git rev-parse "$base^{commit}")
git merge-base --is-ancestor "$base" "$old_head" || die "pr-base is not an ancestor of HEAD"
[[ -z "$(git rev-list --merges "$base..$old_head")" ]] || die "history has merge commits; fold before merging main"
sign=(); [[ "$(git config --bool commit.gpgsign || true)" == true ]] && sign=(-S)
# Never rewrite main's commits: refuse a range that holds a commit reachable from origin/main or main (no fetch).
mains=(); for r in refs/remotes/origin/main refs/heads/main; do git rev-parse -q --verify "$r^{commit}" >/dev/null && mains+=("$r"); done
if (( ${#mains[@]} )); then
  on_main=$(( $(git rev-list --count "$base..$old_head") - $(git rev-list --count "$base..$old_head" --not "${mains[@]}") ))
  (( on_main == 0 )) || die "$on_main commits of pr-base..HEAD are on main; pick a base after them"
fi

# Commits the evidence needs, as full SHAs.
declare -A keep=()
add_keep() { local s; s=$(git rev-parse -q --verify "$1^{commit}" 2>/dev/null) || return 0
  [[ "$s" == "$base" ]] && return 0
  git merge-base --is-ancestor "$base" "$s" && git merge-base --is-ancestor "$s" "$old_head" && keep[$s]=1 || true; }
for dir in "$feature"/reviews/phase-*; do
  [[ -d "$dir" ]] || continue
  [[ -f "$dir/base.sha" ]] && add_keep "$(tr -d '[:space:]' < "$dir/base.sha")"
  if [[ -f "$dir/scaffold.sha" ]]; then s=$(tr -d '[:space:]' < "$dir/scaffold.sha"); add_keep "$s"; add_keep "$s^"; fi
  if [[ -f "$dir/red-commits" ]]; then
    # A line is "<label> <sha>" or "<label> <sha> tooling=<tree>" (red.sh); the SHA is the second field.
    while read -r _ s _; do [[ -n "${s:-}" ]] || continue; add_keep "$s"; add_keep "$s^"; done < "$dir/red-commits"
  fi
done
start_file="$feature/reviews/landing/start.sha"
[[ -z "$design_stage" && -f "$start_file" ]] && add_keep "$(tr -d '[:space:]' < "$start_file")"
keep[$old_head]=1
# Architecture receipt and decision-record commits (plan D12), with their parents.
andy_specs=(":(glob)$feature/reviews/execution/architecture-*.json" ":(glob)$feature/reviews/phase-*/architecture-*.json"
  ":(glob)$feature/reviews/landing/architecture-*.json" ":(glob)$feature/reviews/*/architecture-*-decision.md")
mapfile -t andy_commits < <(git log --format=%H --diff-filter=A --no-renames "$base..$old_head" -- "${andy_specs[@]}")
if [[ -n "$design_stage" ]] && (( ${#andy_commits[@]} )); then
  die "design range adds an architecture receipt or decision record; a design fold cannot keep it as a commit by itself"
fi
for s in "${andy_commits[@]}"; do add_keep "$s"; add_keep "$s^"; done

mapfile -t commits < <(git rev-list --reverse "$base..$old_head")
if [[ -n "$design_stage" ]]; then
  [[ ! -e "$feature/reviews/history-map.txt" ]] || die "fold the design before implementation history"
  for dir in "$feature"/reviews/phase-*; do
    [[ ! -e "$dir" ]] || die "fold the design before recording implementation evidence"
  done
  for c in "${commits[@]}"; do
    while IFS= read -r -d '' path; do
      case "$design_stage:$path" in
        triage:triage/*.md|spec:"$feature"/*|plan:"$feature"/*|tasks:"$feature"/*) ;;
        *) die "design range changes files outside its stage records" ;;
      esac
    done < <(git diff-tree --no-commit-id --name-only --no-renames -r -z "$c")
  done
  [[ ${#commits[@]} -gt 1 ]] || die "design fold needs more than one commit"
fi
parent=$base; group=(); declare -A map=(); new_count=0
author_of() { git log -1 --format='%an <%ae>' "$1"; }
emit_group() {
  local last=${group[-1]} lead="" msg body trailers folded="" c
  # The message comes from the group's first feat/fix commit (the work), else from its last commit.
  for c in "${group[@]}"; do grep -qE '^(feat|fix)[(:!]' <<< "$(git log -1 --format=%s "$c")" && { lead=$c; break; }; done
  [[ -n "$lead" ]] || lead=$last
  for c in "${group[@]}"; do [[ "$c" == "$lead" ]] || folded+="- $(git log -1 --format=%s "$c")"$'\n'; done
  msg=$(git log -1 --format=%B "$lead")
  if [[ -n "$design_stage" ]]; then
    msg="docs($design_stage): approve $design_stage for ${feature##*/}"
  fi
  trailers=$(for c in "${group[@]}"; do git log -1 --format=%B "$c" | git interpret-trailers --parse; done | awk '!seen[$0]++')
  # The last commit's message without its trailing trailer block (trailer lines and blank lines at the end).
  body=$(printf '%s\n' "$msg" | awk -v t="$(printf '%s\n' "$msg" | git interpret-trailers --parse)" '
      BEGIN { n = split(t, a, "\n"); for (i = 1; i <= n; i++) if (a[i] != "") tr[a[i]] = 1 }
      { line[NR] = $0 }
      END { e = NR; while (e > 0 && (line[e] == "" || (line[e] in tr))) e--; for (i = 1; i <= e; i++) print line[i] }')
  [[ -n "$folded" ]] && body+=$'\n\n'"Folded commits:"$'\n'"${folded%$'\n'}"
  body+=$'\n\n'"$trailers"
  local tree an ae ad cn ce
  tree=$(git rev-parse "$last^{tree}")
  an=$(git log -1 --format=%an "$last"); ae=$(git log -1 --format=%ae "$last"); ad=$(git log -1 --format=%aD "$last")
  cn=$(git log -1 --format=%cn "$last"); ce=$(git log -1 --format=%ce "$last")
  parent=$(printf '%s\n' "$body" | GIT_AUTHOR_NAME="$an" GIT_AUTHOR_EMAIL="$ae" GIT_AUTHOR_DATE="$ad" \
    GIT_COMMITTER_NAME="$cn" GIT_COMMITTER_EMAIL="$ce" git commit-tree "${sign[@]}" "$tree" -p "$parent") \
    || die "could not build the folded commit for $last (git commit-tree failed; is the signing key usable?)"
  map[$last]=$parent; new_count=$((new_count + 1)); group=()
}
for c in "${commits[@]}"; do
  if (( ${#group[@]} )) && [[ "$(author_of "${group[-1]}")" != "$(author_of "$c")" ]]; then emit_group; fi
  group+=("$c")
  [[ -n "${keep[$c]+x}" ]] && emit_group
done
(( ${#group[@]} )) && emit_group

problems=()
# Every kept commit maps to a new commit with the identical tree.
for s in "${!keep[@]}"; do
  [[ -n "${map[$s]+x}" ]] || { problems+=("kept commit $s has no new commit"); continue; }
  [[ "$(git rev-parse "$s^{tree}")" == "$(git rev-parse "${map[$s]}^{tree}")" ]] || problems+=("tree differs for $s")
done
[[ "$(git rev-parse "$parent^{tree}")" == "$(git rev-parse "$old_head^{tree}")" ]] || problems+=("folded head tree differs from the old head")
# Each receipt or decision-record commit is still a commit of exactly the same paths, under the same subject.
changed() { git diff-tree --no-commit-id --root -r --name-only --no-renames "$1"; }
for s in "${andy_commits[@]}"; do
  [[ -n "${map[$s]+x}" ]] || continue
  [[ "$(changed "$s")" == "$(changed "${map[$s]}")" ]] || problems+=("architecture commit $s does not keep its paths alone")
  [[ "$(git log -1 --format=%s "$s")" == "$(git log -1 --format=%s "${map[$s]}")" ]] || problems+=("architecture commit $s does not keep its subject")
done
has_sig() { grep -qE '^gpgsig(-sha256)? ' <<< "$(git cat-file commit "$1")"; }
if (( ${#sign[@]} )); then
  for n in "${map[@]}"; do has_sig "$n" || problems+=("folded commit $n is not signed"); done
fi
if (( ${#problems[@]} )); then
  printf '{"ok":false,"old_head":"%s","problems":[%s]}\n' "$old_head" "$(printf '"%s",' "${problems[@]}" | sed 's/,$//')"; exit 1
fi

if [[ -n "$design_stage" && "$new_count" != 1 ]]; then
  die "design fold cannot combine multiple authors"
fi
git update-ref "refs/studio/prefold/$label/$branch" "$old_head"
git reset -q --hard "$parent"

if [[ -n "$design_stage" ]]; then
  printf '{"ok":true,"old_head":"%s","new_head":"%s","commits_before":%d,"commits_after":1,"problems":[]}\n' "$old_head" "$parent" "${#commits[@]}"
  exit 0
fi

# Remap the evidence files and write the map.
remap() { local s full; s=$1; full=$(git rev-parse -q --verify "$s^{commit}" 2>/dev/null) || { echo "$s"; return; }
  [[ -n "${map[$full]+x}" ]] && echo "${map[$full]}" || echo "$full"; }
for dir in "$feature"/reviews/phase-*; do
  [[ -d "$dir" ]] || continue
  for f in base.sha scaffold.sha; do [[ -f "$dir/$f" ]] && remap "$(tr -d '[:space:]' < "$dir/$f")" > "$dir/$f"; done
  if [[ -f "$dir/red-commits" ]]; then
    # Remap the SHA (second field) and write the fields after it (tooling=<tree>) back unchanged.
    tmp=$(mktemp); while read -r l s rest; do [[ -n "${s:-}" ]] && echo "$l $(remap "$s")${rest:+ $rest}"; done < "$dir/red-commits" > "$tmp"; mv "$tmp" "$dir/red-commits"
  fi
done
[[ -f "$start_file" ]] && remap "$(tr -d '[:space:]' < "$start_file")" > "$start_file"
map_file="$feature/reviews/history-map.txt"
{ [[ -s "$map_file" ]] && echo
  echo "# History fold $label of $branch: old commit -> new commit (pre-fold head kept as refs/studio/prefold/$label/$branch, $old_head)."
  for c in "${commits[@]}"; do [[ -n "${map[$c]+x}" ]] && echo "$c ${map[$c]}"; done; } >> "$map_file"
git add "$feature/reviews"
if ! GIT_EDITOR=true git commit -q -s -m "chore($label): remap evidence SHAs after the history fold" \
  -m "base.sha, scaffold.sha and red-commits of every phase now name the folded commits; reviews/history-map.txt maps old to new. Review files keep the SHAs they were written with; the map resolves them." \
  || { (( ${#sign[@]} )) && ! has_sig HEAD; }; then
  git reset -q --hard "$old_head"
  git update-ref -d "refs/studio/prefold/$label/$branch"
  printf '{"ok":false,"old_head":"%s","problems":["the remap commit could not be signed"]}\n' "$old_head"; exit 1
fi
new_head=$(git rev-parse HEAD)
outside=$(git diff --name-only "$old_head" "$new_head" | grep -v -E "^$feature/reviews/(phase-[^/]+/(base\.sha|scaffold\.sha|red-commits)|landing/start\.sha|history-map\.txt)$" || true)
if [[ -n "$outside" ]]; then
  git reset -q --hard "$old_head"
  printf '{"ok":false,"old_head":"%s","problems":["final tree differs outside the evidence files: %s"]}\n' "$old_head" "$(echo $outside)"; exit 1
fi
printf '{"ok":true,"old_head":"%s","new_head":"%s","commits_before":%d,"commits_after":%d,"problems":[]}\n' \
  "$old_head" "$new_head" "${#commits[@]}" "$((new_count + 1))"
