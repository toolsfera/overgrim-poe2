import type { Anchor, Widget } from "../../adapters/ee2/overlay";

/** Config salva do widget do ranking de únicos. */
export interface UniqueRankingWidget extends Widget {
  anchor: Anchor;
  /** Categoria escolhida no filtro; `null` é todas. */
  category: string | null;
}
