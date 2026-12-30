import { computed } from "vue";
import type { ParsedItem } from "@/parser";
import {
  guideBasesFor,
  guideUniqueFor,
} from "../../adapters/ee2-item/item-slot";
import { guidePieceType } from "../../core/build-plan/guide-piece";
import type { ModTierData } from "../../core/crafting/mod-tiers";
import { selectedBuild } from "../build-checker/selected-build";
import { useItemClassName } from "../crafting/item-classes";

/**
 * O tipo de peça que o guia usa neste lugar ("escudos"), quando não é o desta; senão, vazio. É o
 * contrapeso do "vale craftar": o que se gasta nela não segue com a build.
 */
export function useGuidePiece(
  item: () => ParsedItem,
  tiers: () => ModTierData | undefined,
) {
  const classLabel = useItemClassName();
  return computed(() => {
    const slots = selectedBuild.value?.slots;
    const data = tiers();
    const { category, info } = item();

    // Quando o guia quer uma única, o aviso dela já diz isso.
    if (!data || guideUniqueFor(category, slots)) {
      return "";
    }

    const type = guidePieceType(
      data,
      info.refName,
      guideBasesFor(category, slots),
    );
    return type ? classLabel(type).toLowerCase() : "";
  });
}
