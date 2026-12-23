import { reactive } from "vue";

/**
 * Texto da busca de cada guia, fora do componente: a busca geral preenche e
 * abre o guia já filtrado, e a busca continua lá quando a janela reabre.
 */
export const guideQueries = reactive({
  essences: "",
  omens: "",
  augments: "",
  ranking: "",
  /** Sobe quando a busca geral abre o ranking: ele volta para "todas as categorias". */
  rankingReset: 0,
});
