import { reactive } from "vue";
import { defineExtStore } from "../stores/define-ext-store";

/**
 * Texto da busca de cada guia, fora do componente: a busca geral preenche e
 * abre o guia já filtrado, e a busca continua lá quando a janela reabre.
 */
export const { guideQueries } = defineExtStore("guide-query", {
  scope: "session",
  state: () => ({
    guideQueries: reactive({
      essences: "",
      omens: "",
      augments: "",
      ranking: "",
      /** Sobe quando a busca geral abre o ranking: ele volta para "todas as categorias". */
      rankingReset: 0,
    }),
  }),
});
