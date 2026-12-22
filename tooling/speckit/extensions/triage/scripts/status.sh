#!/usr/bin/env bash
# Prints the latest triage record as JSON:
#   {"ok":true,"record":"triage/NNN-slug.md","triage":N,"decision":"...","class":"...","areas":"[..]","status":"...",
#    "target":"...","in_scope":"[..]","semver":"...","spec_prompt":"...","followed_up":["<feature-dir>/phase-<N>", ..]}
# Fails closed: no record, an unknown decision, or a mission/op without a known change class prints "ok":false with
# the problem and exits 1, so a workflow or orchestrator can never read a missing record as "no work".
# followed_up (optional, FR-028) lists the earlier phases the work follows up, as [<feature-dir>/phase-<N>, ...] with
# <feature-dir> the directory name under specs/ or ops/; a malformed value is a problem.
source "$(dirname "${BASH_SOURCE[0]}")/common.sh"
root=$(triage_root); f=$(triage_latest)
[[ -n "$f" ]] || { printf '{"ok":false,"record":"","decision":"missing","status":"missing","problems":["no triage record in triage/"]}\n'; exit 1; }
d=$(triage_field "$f" decision); cls=$(triage_field "$f" class); st=$(triage_field "$f" status)
problems=()
case "$d" in mission|op|fold|none|decision-needed) ;; *) problems+=("decision '$d' is not mission, op, fold, none or decision-needed"); d=invalid ;; esac
case "$st" in proposed|approved|rejected) ;; *) problems+=("status '$st' is not proposed, approved or rejected") ;; esac
n=$(triage_field "$f" triage); [[ "$n" =~ ^[0-9]+$ ]] || { problems+=("triage number '$n' is not a number"); n=0; }
if [[ "$d" == mission || "$d" == op ]]; then
  plan=$(cd "$root" && node tooling/speckit/bin/review-plan.mjs plan "$cls" --areas "$(triage_field "$f" areas | tr -d '[] ')" 2>&1) \
    || problems+=("class/areas rejected: ${plan//\"/\'}")
  route=$(printf '%s' "$plan" | sed -n 's/.*"route":"\([a-z]*\)".*/\1/p')
  [[ -z "$route" || "$route" == "$d" ]] || problems+=("class '$cls' is a $route class, but the decision is $d")
  [[ -n "$(triage_field "$f" spec_prompt)" ]] || problems+=("spec_prompt is empty")
fi
followed=(); fu=$(triage_field "$f" followed_up)
if [[ -n "$fu" ]]; then
  item='[0-9]{3,}-[a-z0-9]+(-[a-z0-9]+)*/phase-[0-9]+'
  if [[ "$fu" =~ ^\[[[:space:]]*\]$ ]]; then :
  elif [[ "$fu" =~ ^\[[[:space:]]*$item([[:space:]]*,[[:space:]]*$item)*[[:space:]]*\]$ ]]; then
    IFS=',' read -r -a followed <<< "${fu:1:${#fu}-2}"
    for i in "${!followed[@]}"; do followed[i]=$(printf '%s' "${followed[i]}" | tr -d '[:space:]'); done
  else
    problems+=("followed_up '$fu' is not a list of <feature-dir>/phase-<N>")
  fi
fi
flist=''; for x in "${followed[@]}"; do flist+="${flist:+,}\"$x\""; done
ok=true; (( ${#problems[@]} == 0 )) || ok=false
plist=''; for p in "${problems[@]}"; do plist+="${plist:+,}\"$(triage_json_escape "$p")\""; done
printf '{"ok":%s,"record":"%s","triage":%d,"decision":"%s","class":"%s","areas":"%s","status":"%s","target":"%s","in_scope":"%s","semver":"%s","spec_prompt":"%s","followed_up":[%s],"problems":[%s]}\n' \
  "$ok" "$(triage_json_escape "${f#"$root"/}")" "$((10#$n))" "$d" "$(triage_json_escape "$cls")" \
  "$(triage_json_escape "$(triage_field "$f" areas)")" "$(triage_json_escape "$st")" \
  "$(triage_json_escape "$(triage_field "$f" target)")" "$(triage_json_escape "$(triage_field "$f" in_scope)")" \
  "$(triage_json_escape "$(triage_field "$f" semver)")" "$(triage_json_escape "$(triage_field "$f" spec_prompt)")" "$flist" "$plist"
[[ "$ok" == true ]]
