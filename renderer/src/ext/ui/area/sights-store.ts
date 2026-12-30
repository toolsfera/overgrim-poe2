import { computed, shallowRef } from "vue";
import { loadAreaSights } from "../../adapters/ext-data/load-crafting-data";
import { useToolStorage } from "../../adapters/host/tool-storage";
import type { SightsByArea } from "../../core/reference/area-sights";
import {
  applySightUpdates,
  type SightUpdate,
} from "../../core/reference/sight-updates";
import { defineExtStore } from "../stores/define-ext-store";

const { base } = defineExtStore("sights", {
  scope: "app",
  state: () => ({ base: shallowRef<SightsByArea>(new Map()) }),
  stored: ["sight-updates"],
});

/** Novidades que o jogador aceitou da IA, por ato. */
export const sightUpdates = useToolStorage<Record<string, SightUpdate>>(
  "sight-updates",
  {},
);

/** O que há em cada área: a lista do app mais as novidades aceitas. */
export const areaSights = computed(() =>
  applySightUpdates(base.value, Object.values(sightUpdates.value)),
);

export async function loadSights(): Promise<void> {
  base.value = (await loadAreaSights()).unwrapOr(new Map());
}

export function saveSightUpdate(act: number, update?: SightUpdate): void {
  const others = Object.entries(sightUpdates.value).filter(
    ([key]) => key !== String(act),
  );
  sightUpdates.value = Object.fromEntries(
    update ? [...others, [String(act), update]] : others,
  );
}
