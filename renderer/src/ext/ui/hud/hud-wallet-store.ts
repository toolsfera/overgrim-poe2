import { computed, ref } from "vue";
import { computeHudWallet, type HudRect } from "../../core/layout/hud-wallet";
import { defineExtStore } from "../stores/define-ext-store";

const { rects, walletOrder, screenHeight } = defineExtStore("hud-wallet", {
  scope: "app",
  state: () => ({
    rects: ref<Record<number, HudRect>>({}),
    walletOrder: ref<number[]>([]),
    screenHeight: ref(
      typeof window === "undefined" ? 1080 : window.innerHeight,
    ),
  }),
});

if (typeof window !== "undefined") {
  window.addEventListener("resize", () => {
    screenHeight.value = window.innerHeight;
  });
}

/** Registra a caixa base (sem transform de wallet) de um widget HUD visível. */
export function registerHudRect(rect: HudRect): void {
  const prev = rects.value[rect.id];

  if (
    prev &&
    Math.abs(prev.left - rect.left) < 1 &&
    Math.abs(prev.top - rect.top) < 1 &&
    Math.abs(prev.right - rect.right) < 1 &&
    Math.abs(prev.bottom - rect.bottom) < 1
  ) {
    return;
  }

  rects.value = { ...rects.value, [rect.id]: rect };
}

/** Remove um widget do cálculo do wallet sem usar delete dinâmico. */
export function unregisterHudRect(id: number): void {
  if (!(id in rects.value)) {
    return;
  }

  rects.value = Object.fromEntries(
    Object.entries(rects.value).filter(([key]) => Number(key) !== id),
  );
}

/** Traz o widget clicado para a frente da pilha wallet dele. */
export function bringToFrontWallet(id: number): void {
  if (walletOrder.value[0] === id) {
    return;
  }

  walletOrder.value = [id, ...walletOrder.value.filter((item) => item !== id)];
}

/** Mapa reativo de posicionamento wallet por `wmId`. */
export const walletMap = computed(() =>
  computeHudWallet(
    Object.values(rects.value),
    walletOrder.value,
    screenHeight.value,
  ),
);
