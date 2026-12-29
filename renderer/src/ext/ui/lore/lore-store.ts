import { reactive, watch } from "vue";
import {
  loadLoreDepth,
  saveLoreDepth,
} from "../../adapters/storage/lore-depth";
import { defineExtStore } from "../stores/define-ext-store";

export const { loreState } = defineExtStore("lore", {
  scope: "session",
  state: () => ({
    loreState: reactive({
      /** "quick": só os resumos. "full": também os detalhes e os lugares. */
      depth: loadLoreDepth(),
      /** Mostra a campanha toda, com spoilers. */
      spoilers: false,
      /** Personagem para rolar até quando a janela abrir (a campanha agora pede). */
      focus: "",
    }),
  }),
});

watch(
  () => loreState.depth,
  (depth) => saveLoreDepth(depth),
);
