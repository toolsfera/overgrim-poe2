import { reactive } from "vue";
import type { GemAttribute, GemKind } from "../../core/reference/gems";
import { defineExtStore } from "../stores/define-ext-store";

/** Filtros do guia de gemas, mantidos entre aberturas da janela. */
export const { gemsState } = defineExtStore("gems", {
  scope: "build",
  state: () => ({
    gemsState: reactive({
      kind: null as GemKind | null,
      attribute: null as GemAttribute | null,
      /** Só as que a build ou o guia usam. */
      mine: false,
      /** Texto da busca; a busca geral preenche ao abrir uma gema. */
      query: "",
      /** Nome em inglês de uma habilidade: mostra só os suportes que servem nela. */
      supportsFor: null as string | null,
    }),
  }),
});
