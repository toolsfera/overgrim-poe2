import { computed } from "vue";
import { useToolStorage } from "../../adapters/host/tool-storage";
import { offerUndo } from "../toast/toast-store";
import { selectedBuildKey } from "./selected-build";
import { defineExtStore } from "../stores/define-ext-store";

/**
 * Skills fora do guia que a pessoa escolheu "Aceitar e manter", guardadas por build.
 */
const stored = useToolStorage<Record<string, string[]>>(
  "accepted-outside-skills",
  {},
);
defineExtStore("accepted-outside", {
  scope: "build",
  state: () => ({}),
  stored: ["accepted-outside-skills"],
});

function listOf(key: string): string[] {
  const raw: unknown = stored.value?.[key];
  return Array.isArray(raw)
    ? raw.filter((value): value is string => typeof value === "string")
    : [];
}

function save(key: string, ids: string[]) {
  const next = { ...stored.value, [key]: ids };

  if (!ids.length) {
    Reflect.deleteProperty(next, key);
  }

  stored.value = next;
}

export const acceptedOutsideIds = computed(() =>
  selectedBuildKey.value ? listOf(selectedBuildKey.value) : [],
);

export const acceptedOutsideCount = computed(
  () => acceptedOutsideIds.value.length,
);

export function isOutsideAccepted(gemId: string): boolean {
  return acceptedOutsideIds.value.includes(gemId);
}

/** Aceita e para de avisar sobre uma skill fora do guia, com Desfazer. */
export function acceptOutsideSkill(gemId: string): void {
  const key = selectedBuildKey.value;

  if (!key || !gemId) {
    return;
  }

  const before = listOf(key);

  if (before.includes(gemId)) {
    return;
  }

  save(key, [...before, gemId]);
  offerUndo("outside_skill_accepted", () => save(key, before));
}

/** Volta a mostrar os avisos de todas as skills aceitas da build atual. */
export function restoreAllOutside(): void {
  const key = selectedBuildKey.value;

  if (!key) {
    return;
  }

  save(key, []);
}
