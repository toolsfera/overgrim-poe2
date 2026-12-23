import { reactive, watch } from "vue";
import {
  loadLoreDepth,
  saveLoreDepth,
} from "../../adapters/storage/lore-depth";

export const loreState = reactive({
  /** "quick": só os resumos. "full": também os detalhes e os lugares. */
  depth: loadLoreDepth(),
  /** Mostra a campanha toda, com spoilers. */
  spoilers: false,
  /** Atos abertos à mão por quem já passou deles sem o log ligado (0 = nenhum). */
  openedThrough: 0,
  /** Personagem para rolar até quando a janela abrir (a campanha agora pede). */
  focus: "",
});

watch(
  () => loreState.depth,
  (depth) => saveLoreDepth(depth),
);
