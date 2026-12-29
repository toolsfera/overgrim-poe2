import { reactive } from "vue";
import type { BaseSortKey } from "../../core/reference/bases";
import { defineExtStore } from "../stores/define-ext-store";

/** Escolha do guia de bases, mantida entre aberturas da janela. */
export const { basesState } = defineExtStore("bases", {
  scope: "build",
  state: () => ({
    basesState: reactive({
      itemClass: "Body Armour",
      runic: false,
      sort: "level" as BaseSortKey,
      direction: "desc" as "asc" | "desc",
      /** Texto da busca; a busca geral preenche ao abrir uma base. */
      query: "",
      /** Só as que a build do verificador já pode vestir. Sem build, não muda nada. */
      forBuild: true,
      /**
       * Tipo de defesa (`subType` da base). `undefined`: o da peça vestida, que é o que a pessoa
       * quer ver primeiro; `null`: todos.
       */
      profile: undefined as string | null | undefined,
      /** Filtros de quem monta filtro de loot ou procura variante da liga. */
      more: false,
      communityOnly: false,
      editingFilter: false,
    }),
  }),
});

/** Abre uma classe já no que serve para a build. */
export function showBases(itemClass: string): void {
  basesState.itemClass = itemClass;
  basesState.profile = undefined;
  basesState.runic = false;
  basesState.query = "";
  basesState.forBuild = true;
}
