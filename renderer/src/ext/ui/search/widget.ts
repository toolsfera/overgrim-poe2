import type { Anchor, Widget } from "../../adapters/ee2/overlay";

/** Config salva do widget do gerador de busca do jogo. */
export interface GameSearchWidget extends Widget {
  anchor: Anchor;
}
