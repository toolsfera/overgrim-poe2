import { computed, type Ref } from "vue";
import { priorityFor } from "../../core/build-plan/slot-priorities";
import type { StatPriority } from "../../core/build-plan/stat-priority";
import type { UniqueMods } from "../../core/uniques/unique-mods";
import {
  categoryOfBase,
  guidePrioritiesFor,
} from "../../adapters/ee2-item/item-slot";
import { uniquesOfBuild } from "../../adapters/ee2-data/build-filter";
import { selectedBuild } from "../build-checker/selected-build";

/** Um único serve quando tem pelo menos tantos mods que o guia procura no lugar dele. */
const MIN_MATCHES = 2;

export interface UniqueFit {
  /** O guia usa este único em alguma etapa, a partir do nível dado. */
  guideFrom?: number;
  worn: boolean;
  /** Prioridades do guia que os mods dele atendem. */
  matches: StatPriority[];
  fits: boolean;
}

/** O que cada único tem a ver com a build escolhida. */
export function useUniqueFit(mods: Ref<Map<string, UniqueMods>>) {
  const guide = computed(() => {
    const out = new Map<string, number>();

    for (const slot of selectedBuild.value?.plan?.slots ?? []) {
      if (!slot.uniqueName) {
        continue;
      }

      const from = slot.levels.min ?? 1;
      out.set(
        slot.uniqueName,
        Math.min(from, out.get(slot.uniqueName) ?? from),
      );
    }

    return out;
  });
  const own = computed(
    () =>
      new Set(selectedBuild.value ? uniquesOfBuild(selectedBuild.value) : []),
  );
  const worn = computed(
    () =>
      new Set(
        selectedBuild.value?.character.items.flatMap((item) =>
          item.rarity === "unique" && item.name ? [item.name] : [],
        ),
      ),
  );

  return function fitOf(name: string, base: string): UniqueFit {
    const build = selectedBuild.value;
    const priorities = build
      ? guidePrioritiesFor(categoryOfBase(base), build.slots)
      : [];
    const lines = mods.value.get(name);
    const texts = [...(lines?.implicits ?? []), ...(lines?.mods ?? [])]
      .filter((line) => !line.variant)
      .map((line) => line.text);
    const matches = priorities.filter((priority) =>
      texts.some((text) => priorityFor(text, [priority])),
    );
    const guideFrom = guide.value.get(name);
    return {
      guideFrom,
      worn: worn.value.has(name),
      matches,
      fits:
        guideFrom !== undefined ||
        own.value.has(name) ||
        matches.length >= MIN_MATCHES,
    };
  };
}
