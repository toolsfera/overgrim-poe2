import { computed, shallowRef } from "vue";
import { canWear } from "../../core/build-checker/guide-hints";
import type { BaseItem } from "../../core/reference/bases";
import type { UniqueMods } from "../../core/uniques/unique-mods";
import {
  localUniqueName,
  priceByName,
} from "../../adapters/ee2-data/known-uniques";
import { uniqueIcon } from "../../adapters/ee2-data/crafting-text";
import { loadUniqueMods } from "../../adapters/ext-data/load-crafting-data";
import { useUniqueFit } from "../uniques/use-unique-fit";
import { useBases } from "../reference/use-worn-bases";
import { selectedBuild } from "./selected-build";

const mods = shallowRef<Map<string, UniqueMods>>(new Map());
let started = false;

export interface SlotUnique {
  ref: string;
  name: string;
  icon?: string;
  level: number;
  /** Quantos mods que o guia procura ela tem. */
  matches: number;
  divines?: number;
}

/** Únicas da mesma classe que já dá para vestir e têm mods que o guia procura no lugar. */
export function useSlotUniques(limit = 3) {
  if (!started) {
    started = true;
    loadUniqueMods()
      .then((result) => result.map((map) => (mods.value = map)))
      .catch(() => undefined);
  }

  const { bases } = useBases();
  const byName = computed(
    () => new Map(bases.value.map((base) => [base.name, base])),
  );
  const fitOf = useUniqueFit(mods);

  return (itemClass: string, skip: readonly (string | undefined)[]) => {
    const character = selectedBuild.value?.character;

    if (!character) {
      return [];
    }

    const wearable = (base?: BaseItem): base is BaseItem =>
      base?.type === itemClass && canWear(base, character);
    return [...mods.value.values()]
      .flatMap((unique): SlotUnique[] => {
        const base = byName.value.get(unique.base);

        if (!wearable(base) || skip.includes(unique.name)) {
          return [];
        }

        const fit = fitOf(unique.name, unique.base);

        if (!fit.fits || fit.worn) {
          return [];
        }

        return [
          {
            ref: unique.name,
            name: localUniqueName(unique.name),
            icon: uniqueIcon(unique.name),
            level: base.level,
            matches: fit.matches.length,
            divines: priceByName("UNIQUE", unique.name),
          },
        ];
      })
      .sort(
        (left, right) =>
          right.matches - left.matches ||
          (left.divines ?? Infinity) - (right.divines ?? Infinity),
      )
      .slice(0, limit);
  };
}
