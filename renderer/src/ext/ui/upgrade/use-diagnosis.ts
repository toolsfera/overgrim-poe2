import { shallowRef } from "vue";
import { buildGemTags } from "../../core/build-checker/build-fit";
import {
  diagnoseItem,
  type Diagnosis,
  type DiagnosisCatalog,
} from "../../core/crafting/item-diagnosis";
import type { Gem } from "../../core/reference/gems";
import {
  loadEssences,
  loadGems,
  loadModTiers,
  loadOmens,
} from "../../adapters/ext-data/load-crafting-data";
import { guidePrioritiesFor } from "../../adapters/ee2-item/item-slot";
import { selectedBuild } from "../build-checker/selected-build";
import type { UpgradeCandidate } from "./upgrade-candidates";

const catalog = shallowRef<DiagnosisCatalog>({ essences: [], omens: [] });
/** Gemas do jogo: dizem se "+1 ao nível de gemas de X" serve à build. */
const gems = shallowRef<Gem[]>([]);
let started = false;

/** O diagnóstico de uma peça contra a build escolhida, o mesmo na Oficina e no Verificador. */
export function useDiagnosis() {
  if (!started) {
    started = true;
    loadGems()
      .then((result) => result.map((list) => (gems.value = list)))
      .catch(() => undefined);
    Promise.all([loadEssences(), loadOmens(), loadModTiers()])
      .then(([essences, omens, tiers]) => {
        catalog.value = {
          essences: essences.unwrapOr([]),
          omens: omens.unwrapOr([]),
          tiers: tiers.unwrapOr(undefined),
        };
      })
      .catch(() => undefined);
  }

  return (candidate?: UpgradeCandidate): Diagnosis | undefined => {
    if (!candidate?.diagnosis) {
      return undefined;
    }

    const build = selectedBuild.value;
    return diagnoseItem(
      candidate.diagnosis,
      build
        ? {
            ...build,
            gemTags: buildGemTags(build.character, gems.value),
            priorities: guidePrioritiesFor(candidate.category, build.slots),
          }
        : null,
      catalog.value,
    );
  };
}
