import { reactive } from "vue";

/** Estado da busca geral, compartilhado entre o atalho e a janela. */
export const lookupState = reactive({
  query: "",
  /** Sobe a cada atalho: a janela foca e seleciona a caixa de busca. */
  focusTick: 0,
});
