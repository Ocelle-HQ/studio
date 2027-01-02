// The gallery's self-tests: pages that show that the checks of the browser tests find what they must find, and a sample
// page for literal text. They are no stories and are not in the catalogue. All data is made up.
import '@ocelle/elements';
import { LitElement, css, html } from 'lit';
import type { TemplateResult } from 'lit';
import { property } from 'lit/decorators.js';
import { copyExactText, exactText, exactTextStyles } from '../../src/elements/studio-rules-screen/exact-text.ts';
import type { Step } from '../steps.ts';

/** Two targets of 12 pixels side by side: axe's `target-size` must report them. */
class SmallTargets extends LitElement {
  static override styles = css`
    button {
      box-sizing: border-box;
      width: 12px;
      height: 12px;
      padding: 0;
    }
  `;

  protected override render(): TemplateResult {
    return html`<button aria-label="One"></button><button aria-label="Two"></button>`;
  }
}

/** An open dialog with a row of 900 pixels: at 390 pixels the window itself does not show it. */
class WideRow extends LitElement {
  static override styles = css`
    div {
      width: 900px;
    }
  `;

  protected override render(): TemplateResult {
    return html`<ocelle-dialog open label="A row that is too wide" close-label="Close"><div>One wide row</div></ocelle-dialog>`;
  }
}

/** One of each: a control to press, fields to fill in, and data to supply. It sends `studio-self-test`. */
class StepsSample extends LitElement {
  @property()
  note = '';

  protected override render(): TemplateResult {
    return html`
      <p>Note: ${this.note}</p>
      <ocelle-form-input label="Name"></ocelle-form-input>
      <ocelle-form-select label="Colour">
        <option value="1">Red</option>
        <option value="2">Blue</option>
      </ocelle-form-select>
      <ocelle-button @ocelle-button-activate=${this.send}>Send</ocelle-button>
      <ocelle-button disabled>Not now</ocelle-button>
      <ocelle-button>Twice</ocelle-button><ocelle-button>Twice</ocelle-button>
    `;
  }

  private value(tag: string): string {
    return this.renderRoot.querySelector<HTMLElement & { value: string }>(tag)!.value;
  }

  private send(): void {
    const detail = { name: this.value('ocelle-form-input'), colour: this.value('ocelle-form-select'), note: this.note };
    this.dispatchEvent(new CustomEvent('studio-self-test', { detail, bubbles: true, composed: true }));
  }
}

/** One text shown literally between two neighbours, the same text in brackets as in a tile, and in both kinds of field. */
class ExactSample extends LitElement {
  static override styles = [
    exactTextStyles,
    css`
      [data-line] {
        display: block;
      }
    `,
  ];

  @property({ attribute: false })
  text = '';

  protected override createRenderRoot(): HTMLElement | DocumentFragment {
    const root = super.createRenderRoot() as ShadowRoot;
    root.addEventListener('copy', (event) => copyExactText(event as ClipboardEvent, root));
    return root;
  }

  protected override render(): TemplateResult {
    return html`
      <div data-line="tags"><span data-before>before </span><span data-text>${exactText(this.text)}</span><span data-after>
        after</span></div>
      <div data-line="brackets">${exactText(this.text, 'brackets')}</div>
      <ocelle-form-textarea label="Several lines" .value=${this.text}></ocelle-form-textarea>
      <ocelle-form-input label="One line" .value=${this.text}></ocelle-form-input>
    `;
  }
}

customElements.define('gallery-small-targets', SmallTargets);
customElements.define('gallery-wide-row', WideRow);
customElements.define('gallery-steps-sample', StepsSample);
customElements.define('gallery-exact-sample', ExactSample);

interface SelfTest {
  component: string;
  args: object;
  steps: readonly Step<object>[];
}

export const selfTests: Readonly<Record<string, SelfTest>> = {
  'small-target': { component: 'gallery-small-targets', args: {}, steps: [] },
  'wide-row-in-dialog': { component: 'gallery-wide-row', args: {}, steps: [] },
  steps: {
    component: 'gallery-steps-sample',
    args: {},
    steps: [{ fill: 'Name', with: 'Ada' }, { fill: 'Colour', with: 'Blue' }, { supply: { note: 'supplied' } }, { press: 'Send' }],
  },
  'step-without-match': { component: 'gallery-steps-sample', args: {}, steps: [{ press: 'Send' }, { press: 'Not there' }] },
  'step-with-two-matches': { component: 'gallery-steps-sample', args: {}, steps: [{ press: 'Twice' }] },
  'step-on-disabled': { component: 'gallery-steps-sample', args: {}, steps: [{ press: 'Not now' }] },
  'exact-text': { component: 'gallery-exact-sample', args: { text: 'Keep each commit small.' }, steps: [] },
};
