import { onMounted, shallowRef } from "vue";
import {
  loadEssences,
  loadGems,
  loadModTiers,
  loadOmens,
} from "../../../adapters/ext-data/load-crafting-data";
import { loadRareEstimateWeights } from "../../../adapters/ext-data/load-rare-estimate-weights";
import type { DiagnosisCatalog } from "../../../core/crafting/item-diagnosis";
import type { RareEstimateWeights } from "../../../core/pricing/rare-estimate";
import type { Gem } from "../../../core/reference/gems";

/** Os dados do jogo que a janela do item lê: gemas, essências, presságios, tiers e pesos de mercado. */
export function useQualityCatalog() {
  const gems = shallowRef<Gem[]>([]);
  const catalog = shallowRef<DiagnosisCatalog>({ essences: [], omens: [] });
  const marketWeights = shallowRef<RareEstimateWeights>();
  onMounted(async () => {
    const [gemData, essences, omens, tiers, weights] = await Promise.all([
      loadGems(),
      loadEssences(),
      loadOmens(),
      loadModTiers(),
      loadRareEstimateWeights(),
    ]);
    marketWeights.value = weights.unwrapOr(undefined);
    gems.value = gemData.unwrapOr([]);
    catalog.value = {
      essences: essences.unwrapOr([]),
      omens: omens.unwrapOr([]),
      tiers: tiers.unwrapOr(undefined),
    };
  });
  return { gems, catalog, marketWeights };
}
