import { computed, shallowRef } from "vue";
import { Host } from "../../adapters/ee2/ipc";
import { scaleFor } from "../../core/layout/screen-scale";

const height = shallowRef(typeof window === "undefined" ? 0 : innerHeight);

if (typeof window !== "undefined") {
  window.addEventListener("resize", () => (height.value = innerHeight));
}

/** A janela de configurações tem tamanho próprio: nela vale a letra escolhida. */
const scale = computed(() =>
  Host.isSettingsWindow ? 1 : scaleFor(height.value),
);

/** O tamanho da letra na tela, em px: o que a pessoa escolheu, menor em notebook pequeno. */
export const rootFontPx = (chosen: number): number => chosen * scale.value;
