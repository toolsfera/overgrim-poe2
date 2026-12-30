import { reactive } from "vue";
import { defineExtStore } from "../stores/define-ext-store";

/** Estado da busca geral, compartilhado entre o atalho e a janela. */
export const { lookupState } = defineExtStore("lookup", {
  scope: "session",
  state: () => ({
    lookupState: reactive({
      query: "",
      /** Sobe a cada atalho: a janela foca e seleciona a caixa de busca. */
      focusTick: 0,
    }),
  }),
});
