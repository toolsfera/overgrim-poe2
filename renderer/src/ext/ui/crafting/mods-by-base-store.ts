import { reactive } from "vue";
import { defineExtStore } from "../stores/define-ext-store";

/**
 * Escolha atual do "Mods por base", compartilhada entre janelas: o price check
 * a preenche com a base e o nível do item checado ("ver mods da base").
 */
export const { modsByBaseState } = defineExtStore("mods-by-base", {
  scope: "session",
  state: () => ({
    modsByBaseState: reactive({
      base: "",
      itemLevel: 82,
      /** Ids de trade dos mods do item checado, para marcar os grupos. */
      highlight: [] as number[],
      /** A base veio de um item checado (mostra o aviso e as marcas). */
      fromItem: false,
    }),
  }),
});

export function showItemInModsByBase(
  base: string,
  itemLevel: number,
  highlight: number[],
): void {
  modsByBaseState.base = base;
  modsByBaseState.itemLevel = itemLevel;
  modsByBaseState.highlight = highlight;
  modsByBaseState.fromItem = true;
}

/** Abre uma base escolhida à mão (sem item checado), no nível já escolhido. */
export function showBaseInModsByBase(base: string): void {
  modsByBaseState.base = base;
  modsByBaseState.highlight = [];
  modsByBaseState.fromItem = false;
}
