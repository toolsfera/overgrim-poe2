import { computed, ref } from "vue";
import type { ParsedItem } from "@/parser";
import type { MapCheckConfig } from "../../adapters/ee2/map-check";
import { evaluateWaystone } from "../../core/waystone/evaluate-waystone";
import { selectActivePresets } from "../../core/waystone/settings";
import type { DangerHit } from "../../core/waystone/types";
import {
  isEvaluableWaystone,
  waystoneInputFromItem,
} from "../../adapters/ee2-item/waystone-input";
import { getWaystoneSettings } from "../../adapters/ee2-config/waystone-settings";
import {
  loadWaystoneData,
  type WaystoneData,
} from "../../adapters/ext-data/load-waystone-data";

/**
 * Avaliação do waystone para a UI: dados empacotados, escolhas do usuário e
 * o resultado do motor. Usada pelo veredito e pelas marcas nas linhas do EE2.
 */
export function useWaystoneEvaluation(
  item: () => ParsedItem,
  config: () => MapCheckConfig,
) {
  const data = ref<WaystoneData | null>(null);
  const loadError = ref<string | null>(null);
  const pending = ref(true);
  loadWaystoneData()
    .then((result) =>
      result.match(
        (value) => (data.value = value),
        (error) => (loadError.value = error),
      ),
    )
    .catch((error: unknown) => (loadError.value = String(error)))
    .finally(() => (pending.value = false));

  const isWaystone = computed(() => isEvaluableWaystone(item()));
  const settings = computed(() => getWaystoneSettings(config()));

  const evaluation = computed(() => {
    if (!data.value || !isWaystone.value) {
      return null;
    }

    return evaluateWaystone(waystoneInputFromItem(item()), {
      presets: selectActivePresets(data.value.presets, settings.value),
      overrides: settings.value.overrides,
      weights: data.value.weights,
    });
  });

  /**
   * Um aviso por linha do map-check do EE2. As linhas dele saem de
   * `item.statsByType`, na mesma ordem, então o índice casa.
   */
  const marks = computed((): Array<DangerHit | null> => {
    const hits = new Map(
      (evaluation.value?.danger.hits ?? []).map((hit) => [hit.statRef, hit]),
    );
    return item().statsByType.map((calc) => hits.get(calc.stat.ref) ?? null);
  });

  return { data, loadError, pending, isWaystone, settings, evaluation, marks };
}
