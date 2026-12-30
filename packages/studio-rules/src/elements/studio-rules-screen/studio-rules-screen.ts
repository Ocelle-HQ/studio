// The Rules screens: a mosaic with one modal per rule. No I/O: the host sets `status` and `view`. Not self-registering:
// `src/index.ts` defines the tag once.
import { LitElement, css, nothing } from 'lit';
import type { TemplateResult } from 'lit';
import { property } from 'lit/decorators.js';
import type { RulesStatus, RulesView } from '../../types.ts';
import { copyExactText, exactTextStyles } from './exact-text.ts';
import { readingState, stateStyles } from './state-parts.ts';

/**
 * The Rules screens: waiting rules, approved rules and questions, each with one modal.
 *
 * @screen
 * @element studio-rules-screen
 * @tagname studio-rules-screen
 */
export class StudioRulesScreen extends LitElement {
  static override styles = [
    css`
      :host {
        display: block;
      }
    `,
    exactTextStyles,
    stateStyles,
  ];

  /** The state of the whole screen. */
  @property({ reflect: true })
  status: RulesStatus = 'loading';

  /** All data of the screen; the last one stays when `status` leaves `ready`. */
  @property({ attribute: false })
  view: RulesView | null = null;

  protected override createRenderRoot(): ShadowRoot {
    const root = super.createRenderRoot() as ShadowRoot;
    root.addEventListener('copy', (event) => copyExactText(event as ClipboardEvent, root));
    return root;
  }

  // The other states are not built yet: they show nothing.
  protected override render(): TemplateResult | typeof nothing {
    return this.status === 'loading' ? readingState() : nothing;
  }
}
