import { Anchor, Widget } from "../overlay/widgets";

export interface XpWidget extends Widget {
  anchor: Anchor;
  showExp: boolean;
  /** [ext] Uma linha só, em cima da barra de XP do jogo. */
  thin?: boolean;
  /** [ext] Onde fica a versão que não está na tela, para trocar sem reposicionar. */
  otherAnchor?: Anchor;
}
