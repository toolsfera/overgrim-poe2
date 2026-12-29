import { reactive } from "vue";
import { defineExtStore } from "../stores/define-ext-store";

/** Filtros do guia da campanha, mantidos entre aberturas da janela. */
export const { campaignState } = defineExtStore("campaign", {
  scope: "session",
  state: () => ({
    campaignState: reactive({
      onlyRewards: false,
      /** Esconde o que já foi marcado como feito. */
      onlyMissing: false,
      /** Texto da busca; a busca geral preenche ao abrir uma área. */
      query: "",
      /** Ato para onde rolar ao abrir; o guia zera depois de usar. */
      focusAct: 0,
    }),
  }),
});
