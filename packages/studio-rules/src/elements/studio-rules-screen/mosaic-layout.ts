// The grid of the mosaic (plan D6): three, two or one column by the width of its own container. It keeps the order of
// the source, so reading, Tab and the eye go the same way (FR-003).
import { css } from 'lit';

export const mosaicLayoutStyles = css`
  ocelle-tab-panel {
    padding-block: var(--ocelle-space-3) 0;
  }
  /* The two ends of a line; the second one wraps under the first. */
  [data-ends] {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    column-gap: var(--ocelle-space-3);
  }
  [data-mosaic-frame] {
    container-type: inline-size;
  }
  [data-mosaic] {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--ocelle-space-4);
  }
  @container (min-width: 640px) {
    [data-mosaic] {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    }
    [data-high] {
      grid-column: span 2;
    }
  }
  @container (min-width: 960px) {
    [data-mosaic] {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr);
    }
  }
`;
