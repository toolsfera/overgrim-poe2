import { offerUndo } from "../toast/toast-store";
import { computed, ref, shallowRef } from "vue";
import { parseClipboard, type ParsedItem } from "@/parser";
import {
  isSimpleCopy,
  snapshotFromText,
} from "../../adapters/ee2-item/snapshot-input";
import { useToolStorage } from "../../adapters/host/tool-storage";
import {
  recordSnapshot,
  type CraftHistory,
} from "../../core/crafting/item-diff";

const stored = useToolStorage<CraftHistory[]>("craft-log", []);

function isHistory(value: unknown): value is CraftHistory {
  const h = value as Partial<CraftHistory> | null;
  return (
    typeof h?.id === "number" &&
    Array.isArray(h.steps) &&
    h.steps.length > 0 &&
    h.steps.every((s) => typeof s?.base === "string" && Array.isArray(s.stats))
  );
}

/** Peças acompanhadas, a mais recente primeiro. */
export const craftHistory = computed(() =>
  Array.isArray(stored.value) ? stored.value.filter(isHistory) : [],
);
/** Peça aberta no painel; copiar outra troca para ela. */
export const openCraftId = ref<number | null>(null);

/** O item inteiro da última captura; só na memória, para o conselho do próximo orbe. */
export const lastCaptured = shallowRef<{
  id: number;
  item: ParsedItem;
} | null>(null);

/** O último item veio do Ctrl+C simples, que não traz os mods. */
export const simpleCopy = ref(false);

/**
 * Guarda o item copiado como um passo (ou abre o histórico dele). Só recebe o que veio de um
 * atalho: a política da GGG permite ler a área de transferência uma vez por tecla apertada,
 * então nada aqui fica olhando o que foi copiado. Devolve se há o que mostrar.
 */
export function captureCraftItem(text: string): boolean {
  simpleCopy.value = isSimpleCopy(text);
  if (simpleCopy.value) return true;
  const snapshot = snapshotFromText(text, Date.now());
  if (!snapshot) return false;
  const next = recordSnapshot(craftHistory.value, snapshot);
  stored.value = next;
  openCraftId.value = next[0].id;
  const item = parseClipboard(text).unwrapOr(null);
  lastCaptured.value = item && { id: next[0].id, item };
  return true;
}

export function forgetCraft(id: number): void {
  const before = stored.value;
  stored.value = craftHistory.value.filter((h) => h.id !== id);
  openCraftId.value = stored.value[0]?.id ?? null;
  offerUndo("craft", () => {
    stored.value = before;
    openCraftId.value = id;
  });
}
