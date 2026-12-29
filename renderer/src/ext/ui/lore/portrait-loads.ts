import { reactive } from "vue";

/**
 * O que já se sabe de cada retrato, enquanto o app estiver aberto: o que carregou aparece direto na
 * próxima vez, e o que falhou não é pedido de novo.
 */
const loads = reactive(new Map<string, "ready" | "broken">());

export const portraitLoad = (src: string) => loads.get(src);

export function setPortraitLoad(src: string, state: "ready" | "broken"): void {
  loads.set(src, state);
}
