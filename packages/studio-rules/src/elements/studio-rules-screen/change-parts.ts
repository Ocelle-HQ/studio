// Row 11 of the form (US5-10; data-model.md, "Cases of the form"): what is new in the version that changes, in the one that
// counts now, and in the chosen project. Everything that has a field in the form is shown; the rest is only said to have changed.
import { html, nothing } from 'lit';
import * as words from '../../defaults/words.ts';
import { equal, hasContent, proposalContent } from '../../logic/differences.ts';
import { touchedBy } from '../../logic/form.ts';
import type { Detail, Project, ProposalDetail, RuleVersion, Snapshot } from '../../types.ts';
import type { Said } from './answer-parts.ts';
import { factList, fields, hiddenFields, section, warning } from './content-parts.ts';
import type { Part } from './content-parts.ts';
import { exactText } from './exact-text.ts';

/** The fields of the form beside the text, in the order of `fields()`. */
const SHOWN = ['reason', 'project', 'priority', 'kinds', 'paths'];

interface Shown {
  field: string;
  row: [string, Part];
}

interface Change {
  heading: string;
  version: RuleVersion;
  /** The names of the fields that changed, as the warning about hidden characters has them. */
  names: string[];
  rows: [string, Part][];
  /** Whether the source or the links changed too: the form keeps those of the draft. */
  isMore: boolean;
}

const waitingIn = (detail: Detail | null): ProposalDetail | null => proposalContent({ detail, preview: null, project: null, publicNow: {} });

/** The proposal itself, and the version that counts now. */
const versionsOf = (detail: Detail | null): (RuleVersion | null)[] => [waitingIn(detail)?.version ?? null, touchedBy(detail).inForce];

/** What is new in each of the two; a version that was not there before is new in all its fields. */
function changesIn(before: Detail | null, now: Detail | null): Change[] {
  const old = versionsOf(before);
  return versionsOf(now).flatMap((version, index) => {
    const was = old[index] ?? null;
    if (version === null) return [];
    const then = was === null ? null : fields(was);
    const shown = fields(version).flatMap(([name, value, part], at): Shown[] => (SHOWN[at] === undefined || then?.[at]?.[1] === value ? [] : [{ field: SHOWN[at], row: [name, part] }]));
    const isText = version.text !== was?.text;
    const isMore = was !== null && !equal([version.source, version.links], [was.source, was.links]);
    if (!isText && shown.length === 0 && !isMore) return [];
    const names = [...(isText ? [words.TEXT_FIELD] : []), ...shown.map(({ field }) => field)];
    return [{ heading: index === 0 ? words.PROPOSAL_NOW : words.COUNTS_NOW, version, names, rows: shown.map(({ row }) => row), isMore }];
  });
}

/** The new values, each with its name, after the warning about what is hidden in them. */
export const changedParts = (before: Snapshot | null, now: Detail | null): Part =>
  html`${changesIn(before?.detail ?? null, now).map(({ heading, version, names, rows }): Part => {
    if (names.length === 0) return nothing;
    const { marked, unmarked } = hiddenFields(version);
    const isNamed = (field: string): boolean => names.includes(field);
    return section(
      heading,
      html`<div data-stack>
        ${warning({ marked: marked.filter(isNamed), unmarked: unmarked.filter(isNamed) })}
        ${isNamed(words.TEXT_FIELD) ? html`<div data-text>${exactText(version.text)}</div>` : nothing} ${rows.length === 0 ? nothing : factList(rows)}
      </div>`,
    );
  })}`;

/** What changed in the chosen project, which the form shows in its fields. */
function projectSays(before: Project | null, now: Project | null): Part[] {
  const named = now ?? before;
  if (named === null) return [];
  const flag = now === null ? words.IS_NOT_KNOWN_NOW : now.public ? words.IS_PUBLIC_NOW : words.IS_PRIVATE_NOW;
  const said: (false | Part)[] = [
    now?.public !== before?.public && html`<div>${exactText(named.name)} ${flag}</div>`,
    now !== null && before !== null && now.name !== before.name && html`<div>${words.PROJECT_RENAMED}</div>`,
    now !== null && before !== null && !equal(now.kinds, before.kinds) && html`<div>${words.KINDS_CHANGED}</div>`,
  ];
  return said.filter((each) => each !== false);
}

/** What the form shows of the other rules that saving touches. */
function endings(detail: Detail | null): unknown {
  if (!hasContent(detail)) return null;
  const waiting = waitingIn(detail);
  return waiting !== null ? [waiting.ends, waiting.clashes, waiting.partly] : detail?.kind === 'rule' && typeof detail.content === 'object' ? detail.content.waiting : null;
}

/** Row 11 in words. `isOther`: what the form shows of saving is not what it showed of `agreed`. */
export function changeSays(agreed: Snapshot | null, shown: Snapshot, detail: Detail | null, isOther: boolean): Said {
  const before = agreed?.detail ?? null;
  const changes = changesIn(before, detail);
  const ofProject = projectSays(agreed?.project ?? null, shown.project);
  const isEnded = touchedBy(before).inForce !== null && touchedBy(detail).inForce === null;
  const isShown = isEnded || isOther || ofProject.length > 0 || changes.some(({ names }) => names.length > 0);
  const isMore = changes.some((each) => each.isMore) || (!isOther && !equal(endings(before), endings(detail)));
  return [
    words.OF_WAITING.IT_CHANGED,
    html`${words.NEW_STATE_FORM} ${isEnded ? html`<div>${words.NONE_COUNTS}</div>` : nothing} ${ofProject} ${isShown ? (isMore ? html`<div>${words.MORE_NOT_SHOWN}</div>` : nothing) : html`<div>${words.CHANGE_NOT_SHOWN}</div>`}`,
  ];
}
