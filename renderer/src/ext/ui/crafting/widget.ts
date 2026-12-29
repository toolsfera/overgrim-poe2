import type { Anchor, Widget } from "../../adapters/ee2/overlay";

/** Config salva do widget do guia de essências. */
export interface EssencesWidget extends Widget {
  anchor: Anchor;
}
