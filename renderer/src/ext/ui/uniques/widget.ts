import type { Anchor, Widget } from "@/web/overlay/widgets";

/** Config salva do widget do ranking de únicos. */
export interface UniqueRankingWidget extends Widget {
  anchor: Anchor;
  /** Categoria escolhida no filtro; `null` é todas. */
  category: string | null;
}
