import { computed, shallowRef } from "vue";
import type { ItemCategory, ParsedItem } from "@/parser";
import { diagnosisItemOf } from "../../adapters/ee2-item/diagnosis-input";
import { loadModTiers } from "../../adapters/ext-data/load-crafting-data";
import type { ModTierData } from "../../core/crafting/mod-tiers";
import { orbAdvice, type OrbAdvice } from "../../core/crafting/orb-advice";
import { itemPotential } from "../../core/crafting/potential";
import { useFitBuild } from "../build-checker/use-fit-build";
import { publishTo } from "./joint-view";
import { useGuidePiece } from "./use-guide-piece";
import { useItemComparison } from "./use-item-comparison";

/** Mais um orbe ou parar? Também conta para a decisão da faixa do topo. */
export function useOrbAdvice(item: () => ParsedItem) {
  const tiers = shallowRef<ModTierData>();
  loadModTiers()
    .then((result) => (tiers.value = result.unwrapOr(undefined)))
    .catch(() => undefined);

  const { active, candidateMods, currentMods, swap, worn } =
    useItemComparison(item);
  const { fitBuild } = useFitBuild(
    () => item().category as ItemCategory | undefined,
  );

  const otherPiece = useGuidePiece(item, () => tiers.value);

  const potential = computed(() =>
    active.value && fitBuild.value && tiers.value
      ? itemPotential({
          item: diagnosisItemOf(item(), tiers.value),
          build: fitBuild.value,
          tiers: tiers.value,
          candidate: candidateMods.value,
          current: currentMods.value,
        })
      : undefined,
  );
  const locked = computed(() => {
    const current = item();
    return Boolean(
      current.isCorrupted ||
      current.isMirrored ||
      current.isSanctified ||
      current.isUnmodifiable,
    );
  });
  const advice = computed<OrbAdvice | undefined>(() =>
    active.value && fitBuild.value && tiers.value && !locked.value
      ? orbAdvice(swap.value, potential.value, !!otherPiece.value, worn.value)
      : undefined,
  );
  publishTo("orb", () => advice.value);

  return { advice, potential, otherPiece };
}
