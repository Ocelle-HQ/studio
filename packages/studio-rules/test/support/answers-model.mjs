// What the modal of a waiting or an approved rule must offer and send, by the text of data-model.md alone. It shares no
// code with the screen, and imports nothing: the random sequences run the screen beside it.
//
// It knows contents only by their name. `details['proposal:1'] = { id, order, is }`, where `is` is 'reading', 'unread',
// 'gone' or a content: 'a' and 'b' (two texts), 'missing' (a text that the answer touches is missing), 'paused' (a state
// that nobody knows), 'answered', 'approved' and 'approved-given' (P: a no, a yes that public projects still need one of their
// own for, and one with that), 'given' and 'none' (R: with a yes for public projects, and one that applies to none of them),
// and 'paused-given' (R: that yes, and a state that nobody knows).
// `previews[1] = { order, is }` is the same with 'a' and 'b'. `own` and `other` are the public flags of the rule's project
// and of another one in the preview.
// `says` in `supply` tells what the list shows of approved versions: 'given', 'none' or 'paused'. The list is a new one with
// `isNewList`; with `isUnread` there is none.
// With `isForAll` each rule is for all projects: then the first flag is that of one more project in the preview.

/** Without content. 'away' is only on the screen: a preview that was there and that the host took away; it is missing. */
const NONE = ['reading', 'unread', 'gone', 'away'];
const has = (part) => part !== null && part !== undefined && !NONE.includes(part.is);
const isThere = (part) => has(part) || part?.is === 'gone';
const NEW_STATE = ['newer-version', 'record-changed'];
const FOR_NOW = ['no-proof', 'not-stored', 'wait', 'something-else'];

export function answersModel({ isForAll = false } = {}) {
  const world = { status: 'ready', details: {}, previews: {}, own: true, other: false, lists: {} };
  /** By item: `{ action, is, order, mind, wasOut, isIn, wasShown, isOver, old }`; `is` null: nothing was heard. */
  const answers = {};
  /** By item: the greatest number that was read when it left its list. */
  const left = {};
  /** By item: the last number that was heard about it. */
  const heard = {};
  /** The approvals that were stored, by number, and whether their message is short: once it is, it stays so. */
  const approvals = {};
  /** By approved version: `{ canCome, order }`, whether a yes for public projects can still come, and what said so last. */
  const known = {};
  /** What the list shows of approved versions, where that is not 'a'. */
  const listed = {};
  /** The greatest number that was supplied. */
  let top = 0;
  /** `{ is: 'item' | 'public', kind, id, step, isByLoss }`; `isByLoss`: a lost approval was stored, and the question followed. */
  let modal = null;
  /** What is on the screen, and what the person goes on with: `{ detail, preview, own, other }`. */
  let eyes = null;
  let mind = null;

  const key = () => `${modal.kind}:${modal.id}`;
  const answer = () => answers[key()];
  const isOnItsWay = (each) => each !== undefined && [null, 'sent', 'proof'].includes(each.is);
  /** The result that decides or adds its sentence; undefined without one. */
  const word = () => (answer() === undefined || answer().isOver ? undefined : answer().is);

  function look() {
    if (modal === null || (isOnItsWay(answer()) && eyes !== null)) return;
    const newest = (supplied, before, again) => {
      // What the person asked for is being read until something with a greater number is there. A read that was under way
      // already is not marked: it ends under its own number.
      if (before?.isAsked && !(supplied?.order > before.order)) return before;
      // A part that is missing for a moment lets no older one in; without details they are being read, without a preview it is missing.
      if (supplied === undefined) return before ? { ...before, is: again } : null;
      return before && supplied.order < before.order ? before : supplied;
    };
    const detail = newest(world.details[key()], eyes?.detail, 'reading');
    // A waiting rule for a project that the details call public needs the preview, and so does the question about public projects.
    const needs = modal.is === 'public' || (modal.kind === 'proposal' && !isForAll && (has(detail) || eyes?.preview != null));
    const preview = needs ? newest(world.previews[modal.id], eyes?.preview, 'away') : null;
    eyes = { detail, preview, own: has(preview) ? world.own : undefined, other: has(preview) ? world.other : undefined };
    mind ??= { detail: null, preview: null };
    if (NEW_STATE.includes(word())) return;
    if (!has(mind.detail) && has(detail)) mind = { ...mind, detail };
    if (!has(mind.preview) && has(preview) && (detail === null || has(detail))) mind = { ...mind, preview, own: eyes.own, other: eyes.other };
  }

  /** The own flag: of the preview on the screen, else of the one the person went on with; undefined: the details count. */
  const ownFlag = () => (isForAll ? undefined : has(eyes.preview) ? eyes.own : has(mind.preview) ? mind.own : undefined);
  const wantsPreview = () => modal.is === 'public' || (modal.kind === 'proposal' && !isForAll && [true, undefined].includes(ownFlag()));

  function isChanged() {
    if (has(eyes.detail) && (has(mind.detail) ? eyes.detail.is !== mind.detail.is || eyes.detail.id !== mind.detail.id : NEW_STATE.includes(word()))) return true;
    return has(eyes.preview) && has(mind.preview) && (eyes.preview.is !== mind.preview.is || eyes.own !== mind.own || eyes.other !== mind.other);
  }
  const answersIt = () => {
    const { detail } = eyes;
    if (!isThere(detail)) return false;
    return detail.order > answer().order || (has(detail) && (!has(mind.detail) || detail.is !== mind.detail.is || detail.id !== mind.detail.id));
  };

  /** The first row that is true, and what it offers before a refusal takes something away. */
  function rowOf() {
    const { detail, preview } = eyes;
    const is = word();
    const again = detail?.is === 'reading' ? [] : ['read-again'];
    if (isOnItsWay(answer())) return [1];
    if (world.status === 'signed-out' || (is === 'signed-out' && !answer().isIn)) return [2, 'sign-in'];
    if (world.status === 'offline') return [3];
    if (is === 'lost') return [4, ...again];
    if (NEW_STATE.includes(is) && !answersIt()) return [5, ...again];
    if (is === 'rule-ended') return [6, 'write-new'];
    if (is === 'answered' || (modal.kind === 'proposal' && ['answered', 'approved', 'approved-given'].includes(detail?.is))) return [7];
    if (is === 'stored' && answer().action !== 'give-to-public') return [8];
    if (detail?.is === 'gone' || (key() in left && (detail?.order ?? 0) <= left[key()])) return [8];
    // What was read before the end of the answer is not what counts now.
    // A read that began after it can fail, and that is said.
    if ((is === 'stored' || answer()?.isOver) && (detail?.order ?? 0) <= answer().order) return [9];
    if (detail === null && modal.is !== 'public') return [9];
    if (detail?.is === 'reading') return [9];
    if (detail?.is === 'unread') return [10, 'read-again'];
    if (modal.is === 'public' && (['given', 'none'].includes(detail?.is) || ownFlag() === false)) return ['10a'];
    if (isChanged()) return [11, 'go-on'];
    if (modal.is === 'public' && ownFlag() === null) return ['11a'];
    if (['paused', 'paused-given'].includes(detail?.is)) return [12];
    const give = modal.kind === 'rule' && !['given', 'none'].includes(detail?.is) ? ['ask-public'] : [];
    if (detail?.is === 'missing' && modal.is !== 'public') return modal.kind === 'rule' ? [13, ...give] : [13, 'reject'];
    if (wantsPreview() && !has(preview)) {
      const more = preview?.is === 'reading' ? [] : ['read-again'];
      return [14, ...more, ...(modal.is === 'public' ? [] : ['reject'])];
    }
    if (modal.is === 'public') return [15, 'give-to-public'];
    return modal.kind === 'rule' ? [15, 'stop', ...give] : [15, 'approve', 'reject'];
  }

  function offer() {
    const [row, ...actions] = rowOf();
    if (modal.step !== 'read') return { row: null, actions: [`confirm-${modal.step}`, 'back'] };
    const is = word();
    const allowed = ['replaced-not-in-force', 'reach', 'separate-yes'].includes(is) ? actions.filter((each) => each !== 'approve') : actions;
    if (is === 'replaced-not-in-force' && row >= 13) allowed.push('write-new');
    if (is === 'separate-yes' && row >= 14 && modal.kind === 'proposal') allowed.push('approve-without');
    return { row, actions: allowed };
  }

  /** After each event: a confirmation stays only while its answer is allowed; what the modal showed is noted. */
  function settle() {
    if (modal === null) return;
    const [row, ...actions] = rowOf();
    if (modal.step !== 'read' && !(row >= 13 && actions.includes(modal.step))) modal.step = 'read';
    if (answer() !== undefined && row !== 1 && row !== 3 && (row !== 2 || word() === 'signed-out')) answer().wasShown = true;
  }

  /** A part that the person asks for: it is being read from now on, and what is there with this number does not end that. */
  const asked = (part) => (part?.is === 'reading' ? part : { order: part?.order ?? 0, is: 'reading', isAsked: true });
  function askPreview() {
    // Without details a waiting rule does not show its preview yet, but an old one can be there.
    const there = eyes.preview ?? world.previews[modal.id];
    if (!has(there)) eyes = { ...eyes, preview: asked(there), own: undefined, other: undefined };
  }

  const shut = () => {
    modal = null;
    eyes = null;
    mind = null;
  };

  /** The details that end a result, also while no modal is open. */
  function end() {
    for (const [item, each] of Object.entries(answers)) {
      const detail = world.details[item];
      if (!isThere(detail) || !(detail.order > each.order)) continue;
      const isEnd = ['lost', 'answered'].includes(each.is) || each.isOver || (NEW_STATE.includes(each.is) && detail.is === 'gone') || (each.is === 'stored' && has(detail));
      if (!isEnd) continue;
      delete answers[item];
      // A loss in the question about public projects counts as done when the details show the yes and the version counts.
      if (each.is === 'lost' && detail.is === 'given' && modal?.is === 'public' && key() === item) shut();
      if (each.is !== 'lost' || each.action !== 'approve' || detail.is !== 'approved') continue;
      const isAsked = modal !== null && key() === item;
      approvals[each.order] = { id: Number(item.split(':')[1]), order: each.order, needsYes: true, isShort: isAsked };
      // A lost approval that was stored: the question takes the place of the open modal.
      if (isAsked) {
        const { id } = modal;
        shut();
        modal = { is: 'public', kind: 'rule', id, step: 'read', isByLoss: true };
      }
    }
  }

  /** What was read last of an approved version. That it does not wait any more says nothing of it. */
  function newestOf(id) {
    const [approved, waiting] = [world.details[`rule:${id}`], world.details[`proposal:${id}`]];
    const all = [...(isThere(approved) ? [approved] : []), ...(has(waiting) ? [{ ...waiting, isWaiting: true }] : [])];
    return all.sort((a, b) => b.order - a.order)[0];
  }

  /** What was read about public projects stays known: only content with a greater number takes it back. */
  function learn(id, order, canCome) {
    if (order > (known[id]?.order ?? 0)) known[id] = { canCome, order };
  }
  function learnAll(isNewList) {
    for (const [item, { id, order, is }] of Object.entries(world.details)) {
      if (item.startsWith('rule')) {
        if (['a', 'b', 'missing'].includes(is)) learn(id, order, true);
        if (['given', 'none', 'paused', 'paused-given', 'gone'].includes(is)) learn(id, order, false);
      } else {
        if (is === 'approved') learn(id, order, true);
        if (is === 'approved-given' || is === 'answered') learn(id, order, false);
      }
    }
    if (!isNewList) return;
    for (const item of Object.keys(world.lists)) {
      const id = Number(item.split(':')[1]);
      if (item.startsWith('rule') && item in listed) known[id] = { canCome: false, order: Math.max(top, known[id]?.order ?? 0) };
    }
  }

  /** A message about an approval becomes short as soon as anything else is known of the rule. */
  function shorten() {
    for (const each of Object.values(approvals)) {
      const { id, order, needsYes } = each;
      const item = `rule:${id}`;
      const newest = newestOf(id);
      const isNew = newest?.order > order;
      const counts = newest?.isWaiting ? ['approved', 'approved-given'] : ['a', 'b', 'missing', 'given', 'none'];
      const inList = world.isUnread || !world.lists[item] ? undefined : listed[item];
      const isReplaced = !world.isUnread && Object.keys(world.lists).some((other) => other.startsWith('rule') && Number(other.split(':')[1]) > id);
      each.isShort ||=
        isReplaced || inList === 'paused' ||
        isOnItsWay(answers[item]) || item in heard || heard[`proposal:${id}`] > order || (item in left && (isThere(world.details[item]) ? world.details[item].order : 0) <= left[item]) || (isNew && !counts.includes(newest.is)) ||
        (needsYes && ((isNew && ['given', 'none', 'approved-given'].includes(newest.is)) || inList !== undefined || (!isForAll && world.own !== true)));
    }
  }

  function hear({ kind, id, action, is, order, next, needsPublic }) {
    const item = `${kind}:${id}`;
    heard[item] = order;
    const isOpen = modal !== null && key() === item;
    const each = { ...answers[item], is, order };
    if (is === 'sent' || is === 'proof') {
      answers[item] = each;
      return;
    }
    if (is === 'newer-version') {
      delete answers[item];
      const target = `${kind}:${next}`;
      if (answers[target] === undefined || answers[target].isOver) answers[target] = { ...each, old: item, wasShown: false };
      if (!isOpen) return;
      modal = { is: 'item', kind, id: next, step: 'read' };
      eyes = null;
      mind = answers[target].mind ?? mind;
      return;
    }
    answers[item] = each;
    if (is === 'stored' && action === 'give-to-public') learn(id, order, false);
    const isAsking = isOpen && modal.kind === 'proposal' && each.action === 'approve' && needsPublic;
    if (is === 'stored' && action === 'approve') approvals[order] = { id, order, needsYes: needsPublic, isShort: isAsking };
    if (is !== 'stored' || !isOpen) return;
    shut();
    if (isAsking) modal = { is: 'public', kind: 'rule', id, step: 'read' };
  }

  return {
    get isOpen() {
      return modal !== null;
    },
    /** The item of the open modal, and whether an answer to it is on its way. */
    get item() {
      return modal === null ? null : { ...modal, isOnItsWay: isOnItsWay(answer()) };
    },
    get onTheirWay() {
      return Object.entries(answers).flatMap(([item, each]) => (isOnItsWay(each) ? [{ item, action: each.action }] : []));
    },
    offer,
    /** Whether the message about the approval with this number says no more than "Approved."; undefined: there was none. */
    isShort: (order) => approvals[order]?.isShort,
    /**
     * Whether the tile of an approved version, or its modal with this content, may say who does not get it yet. A refusal
     * that names a newer version counts for both.
     */
    saysYet(id, is = 'a') {
      const item = `rule:${id}`;
      if (answers[item] !== undefined) return false;
      if (Object.values(answers).some((each) => each.is === 'newer-version' && !each.isOver && each.old === item)) return false;
      return !['given', 'none', 'paused', 'paused-given'].includes(is) && known[id]?.canCome !== false;
    },
    /** The content of the approved rule in the open modal; null without one. */
    get readRule() {
      return modal?.is === 'item' && modal.kind === 'rule' && has(eyes.detail) ? eyes.detail.is : null;
    },
    /** The host supplies something, and results after it. */
    supply({ results = [], details = {}, previews = {}, leaves = [], enters = [], says = {}, isNewList = true, isUnread = false, ...more }) {
      Object.assign(world, more, { isUnread });
      Object.assign(world.details, details);
      Object.assign(world.previews, previews);
      for (const item of enters) {
        world.lists[item] = true;
        delete left[item];
      }
      for (const item of leaves) {
        if (!world.lists[item]) continue;
        delete world.lists[item];
        const isSeen = modal !== null && key() === item ? (eyes?.detail?.order ?? 0) : 0;
        left[item] = Math.max(isSeen, world.details[item]?.order ?? 0);
      }
      Object.assign(listed, says);
      top = Math.max(top, ...[...Object.values(details), ...Object.values(previews), ...results].map(({ order }) => order));
      results.forEach(hear);
      end();
      for (const each of Object.values(answers)) {
        if (world.status === 'signed-out') each.wasOut = true;
        if (world.status === 'ready' && each.wasOut) each.isIn = true;
      }
      learnAll(isNewList && !isUnread);
      shorten();
      look();
      settle();
    },
    /** Opens an item; the intent. */
    open(kind, id) {
      // While the refusal of a newer version decides, everything that would open the old one opens that one.
      const moved = Object.entries(answers).find(([, each]) => each.is === 'newer-version' && !each.isOver && each.old === `${kind}:${id}`);
      const target = moved === undefined ? id : Number(moved[0].split(':')[1]);
      modal = { is: 'item', kind, id: target, step: 'read' };
      eyes = null;
      mind = answer()?.mind ?? null;
      look();
      settle();
      return { is: 'open', kind, id: target };
    },
    close() {
      if (modal.step !== 'read') modal.step = 'read';
      else {
        const each = answer();
        if (each?.wasShown && !each.isOver) {
          if (FOR_NOW.includes(each.is) || (each.is === 'signed-out' && each.isIn)) delete answers[key()];
          else if (each.is === 'rule-ended') each.isOver = true;
        }
        shut();
      }
    },
    /** Presses an action; the intent, or null. */
    press(action) {
      const { row, actions } = offer();
      if (!actions.includes(action)) return null;
      const { kind, id } = modal;
      const send = (is) => {
        answers[key()] = { action: is, is: null, order: 0, mind, wasOut: false, isIn: false, wasShown: false, isOver: false };
        modal.step = 'read';
      };
      const orders = { detail: has(eyes.detail) ? eyes.detail.order : null, preview: eyes.preview?.order ?? null };
      let intent = null;
      if (action === 'sign-in') intent = { is: 'sign-in' };
      else if (action === 'back') modal.step = 'read';
      else if (action === 'reject' || action === 'stop') modal.step = action;
      else if (action === 'confirm-reject' || action === 'confirm-stop') {
        send(action.slice(8));
        intent = { is: action.slice(8), id };
      } else if (action === 'approve' || action === 'approve-without') {
        const carries = action === 'approve' && wantsPreview();
        send('approve');
        intent = { is: 'approve', id, carries, detail: orders.detail, preview: carries ? orders.preview : null };
      } else if (action === 'give-to-public') {
        send('give-to-public');
        intent = { is: 'give-to-public', id, ...orders };
      } else if (action === 'ask-public') {
        modal = { is: 'public', kind, id, step: 'read' };
        look();
        askPreview();
        intent = { is: 'read-preview', id };
      } else if (action === 'read-again') {
        const isPreview = row === 14;
        if (!isPreview) eyes = { ...eyes, detail: asked(eyes.detail) };
        // To open a waiting rule asks for its preview too.
        if (isPreview || modal.kind === 'proposal') askPreview();
        intent = isPreview && modal.is === 'public' ? { is: 'read-preview', id } : { is: 'open', kind, id };
      } else if (action === 'go-on') {
        const keeps = !has(eyes.preview) && has(mind.preview) && mind.detail?.id === eyes.detail?.id;
        mind = { detail: eyes.detail, ...(has(eyes.preview) ? { preview: eyes.preview, own: eyes.own, other: eyes.other } : keeps ? { preview: mind.preview, own: mind.own, other: mind.other } : { preview: null }) };
        if ([...NEW_STATE, 'replaced-not-in-force', 'reach', 'separate-yes'].includes(word())) delete answers[key()];
      }
      shorten();
      settle();
      return intent;
    },
  };
}
