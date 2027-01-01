// Many screens, or one that is used from here, on one page and with few trips to it. What a person does is done in the page:
// the same controls are found by their words, and each step waits until nothing has an update to do. Tests of real keys, of the
// pointer and of motion use `screen.mjs`.
/* global document, customElements, CustomEvent, Event, InputEvent, MessageChannel, requestAnimationFrame */

/**
 * Runs in the page: plays each list of steps on a screen of its own, or the first list on the screen that is there
 * (`isOwn`), and gives what each look shows. A step is data, a tab, a tile, a press, a field, closing, or the focus.
 */
async function play({ scripts, isOwn = false }) {
  await customElements.whenDefined('studio-rules-screen');
  const words = (node) => (node?.textContent ?? '').replace(/\s+/g, ' ').trim();
  const seen = [];
  for (const steps of scripts) {
    const screen = isOwn ? document.querySelector('studio-rules-screen') : document.createElement('studio-rules-screen');
    if (!isOwn) document.body.append(screen);
    const root = () => screen.shadowRoot;
    const dialog = () => root().querySelector('ocelle-dialog[open]');
    const inner = (each) => each.shadowRoot?.querySelector('button, textarea, select') ?? each;
    // The browser takes the focus from a control that is disabled when it draws the page.
    const rest = async (isDrawn = false) => {
      for (let turn = 0; turn < 3; turn += 1) {
        await screen.updateComplete;
        await new Promise((resolve) => {
          const { port1, port2 } = new MessageChannel();
          port1.onmessage = resolve;
          port2.postMessage(0);
        });
      }
      if (isDrawn) for (let turn = 0; turn < 2; turn += 1) await new Promise((resolve) => requestAnimationFrame(resolve));
    };
    const only = (all, what) => {
      if (all.length !== 1) throw new Error(`${all.length} of ${what} in: ${words(dialog() ?? root())}`);
      return all[0];
    };
    const isHere = (each) => each.checkVisibility();
    /**
     * Everything that the modal shows: each text, each fact with its name and each field with its value. Without the
     * controls, the first line, what the row and the last result say, and what a form shows only as new.
     */
    const contentOf = (open) => {
      const NEW = ['The proposal now', 'The version that counts now'];
      const isLeftOut = (each) =>
        each.matches('ocelle-button, option, ocelle-notice[data-row], [data-start]') || (open.querySelector('textarea, ocelle-form-textarea') !== null && each.matches('[data-stack]') && NEW.includes(words(each.firstElementChild)));
      const all = [];
      const visit = (node) => {
        if (node.nodeType === 3 && words(node) !== '') all.push(words(node));
        if (node.nodeType !== 1 || isLeftOut(node)) return;
        if (node.localName === 'ocelle-fact') return void all.push(`${node.label}: ${words(node)}`);
        if (node.localName.startsWith('ocelle-form-')) all.push(`${node.label}: ${node.localName === 'ocelle-form-select' ? [...node.querySelectorAll('option')].filter((each) => each.selected).map(words) : node.value}`);
        for (const each of node.childNodes) visit(each);
      };
      for (const each of open.childNodes) visit(each);
      return all;
    };
    const states = [];
    const show = () => {
      const open = dialog();
      const own = root().activeElement;
      return open === null
        ? null
        : {
            title: open.label,
            text: words(open),
            first: words(open.querySelector('[data-start]')),
            actions: [...open.querySelectorAll('ocelle-button')].map(words),
            isLost: document.activeElement === document.body || document.activeElement === null,
            isStart: own?.hasAttribute('data-start') === true,
            rows: [...open.querySelectorAll('[data-row]')].map((each) => ({ row: each.dataset.row, says: words(each) })),
            content: contentOf(open),
            parts: [...open.querySelectorAll('h3')].map((heading) => {
              const part = heading.closest('[data-stack]');
              return { heading: words(heading), text: words(part), facts: Object.fromEntries([...part.querySelectorAll('ocelle-fact')].map((each) => [each.label, words(each)])) };
            }),
          };
    };
    for (const step of steps) {
      if (step.data !== undefined) Object.assign(screen, step.data);
      if (step.tab !== undefined) root().querySelector('ocelle-tabs').dispatchEvent(new CustomEvent('ocelle-tabs-change', { detail: { value: step.tab } }));
      if (step.tile !== undefined) only([...root().querySelectorAll('ocelle-action-row')].filter((row) => row.getAttribute('row-id') === step.tile), step.tile).dispatchEvent(new CustomEvent('ocelle-action-row-activate'));
      if (step.words !== undefined) only([...root().querySelectorAll('ocelle-action-row')].filter((row) => isHere(row) && words(row).includes(step.words)), `a tile with "${step.words}"`).dispatchEvent(new CustomEvent('ocelle-action-row-activate'));
      if (step.press !== undefined) {
        const found = [...(dialog() ?? root()).querySelectorAll('ocelle-button, ocelle-segment')].filter((each) => isHere(each) && words(each) === step.press);
        // The steps end here if the press is not there.
        if (step.may === true && found.length === 0) break;
        const button = inner(only(found, step.press));
        button.focus();
        button.click();
      }
      if (step.close === true) (dialog() ?? only([], 'an open modal')).dispatchEvent(new CustomEvent('ocelle-dialog-close-request', { cancelable: true }));
      if (step.field !== undefined) {
        const field = inner(only([...dialog().querySelectorAll(`[data-field="${step.field}"]`)], step.field));
        field.value = step.value;
        field.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
        field.dispatchEvent(new Event('change', { bubbles: true }));
      }
      if (step.more === true) dialog().querySelector('ocelle-disclosure').open = true;
      await rest();
      if (step.focus !== undefined) {
        const control = step.focus === 'close' ? [...dialog().shadowRoot.querySelectorAll('button')][0] : only([...dialog().querySelectorAll(step.focus)], step.focus);
        (control.localName === 'ocelle-disclosure' ? (control.querySelector('summary') ?? control.shadowRoot.querySelector('summary')) : inner(control)).focus();
        if (document.activeElement !== screen) throw new Error(`${step.focus} cannot have the focus`);
      }
      // `look: 'words'`: only what is there, without waiting for the focus.
      if (step.look !== undefined) {
        if (step.look === true) await rest(true);
        states.push(show());
      }
    }
    seen.push(states);
    if (!isOwn) screen.remove();
  }
  return seen;
}

/** What each of these screens shows: a list of states for each. */
export const playAll = (gallery, scripts) => gallery.visit({ story: 'screen-reading' }, { height: 100 }, (page) => page.evaluate(play, { scripts }));

/** These steps on the screen of the open story: what each look shows. */
export const playHere = async (page, ...steps) => (await page.evaluate(play, { scripts: [steps], isOwn: true }))[0];
