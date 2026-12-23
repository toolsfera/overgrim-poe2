import { ref } from "vue";

/**
 * Os widgets que ficam sobre o jogo com o overlay fechado estão escondidos? Vale até apertar
 * de novo ou reiniciar o app. Com o overlay aberto (Shift+Space) tudo aparece como sempre.
 */
export const gameWidgetsHidden = ref(false);

export function toggleGameWidgets(): void {
  gameWidgetsHidden.value = !gameWidgetsHidden.value;
}

/** Janelas que só abrem pela tecla delas: esconder deixaria o Ctrl+D sem resposta. */
const OPENED_BY_KEY = new Set([
  "price-check",
  "item-check",
  "delve-grid",
  "ext-craft-log",
]);

export function isHiddenInGame(wmType: string): boolean {
  return gameWidgetsHidden.value && !OPENED_BY_KEY.has(wmType);
}
