import { computed, shallowRef, type ComputedRef } from "vue";
import type { ItemCategory } from "@/parser";
import { loadGems } from "../../adapters/ext-data/load-crafting-data";
import { guidePrioritiesFor } from "../../adapters/ee2-item/item-slot";
import {
  buildFit,
  buildGemTags,
  type BuildForFit,
  type FitReason,
} from "../../core/build-checker/build-fit";
import type { Gem } from "../../core/reference/gems";
import { selectedBuild } from "./selected-build";

/** As gemas são fixas: carregam uma vez para todas as janelas. */
const gems = shallowRef<Gem[]>([]);
let started = false;

/**
 * A build carregada no formato das regras do Ctrl+E (prioridade do guia, lacunas da build,
 * nível de gemas), para o lugar em que a peça entra. `reasonsFor` diz por que um mod serve.
 */
export function useFitBuild(category: () => ItemCategory | undefined): {
  fitBuild: ComputedRef<BuildForFit | null>;
  reasonsFor: (label: string, refs: string[]) => FitReason[];
} {
  if (!started) {
    started = true;
    loadGems()
      .then((result) => result.map((list) => (gems.value = list)))
      .catch(() => (started = false));
  }

  const fitBuild = computed<BuildForFit | null>(() => {
    const build = selectedBuild.value;
    return build
      ? {
          character: build.character,
          findings: build.findings,
          gemTags: buildGemTags(build.character, gems.value),
          priorities: guidePrioritiesFor(category(), build.slots),
        }
      : null;
  });
  return {
    fitBuild,
    reasonsFor: (label, refs) =>
      fitBuild.value && refs.length
        ? (buildFit([{ label, refs }], fitBuild.value)[0]?.reasons ?? [])
        : [],
  };
}
