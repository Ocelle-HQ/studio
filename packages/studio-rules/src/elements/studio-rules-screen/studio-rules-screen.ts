// The Rules screens: a mosaic with one modal per rule. No I/O: the host sets `status` and `view`. Not self-registering:
// `src/index.ts` defines the tag once.
import { LitElement, nothing } from 'lit';
import { property } from 'lit/decorators.js';
import type { RulesStatus, RulesView } from '../../types.ts';

/**
 * The Rules screens: waiting rules, approved rules and questions, each with one modal.
 *
 * @screen
 * @element studio-rules-screen
 * @tagname studio-rules-screen
 */
export class StudioRulesScreen extends LitElement {
  /** The state of the whole screen. */
  @property({ reflect: true })
  status: RulesStatus = 'loading';

  /** All data of the screen; the last one stays when `status` leaves `ready`. */
  @property({ attribute: false })
  view: RulesView | null = null;

  protected override render(): typeof nothing {
    return nothing;
  }
}
