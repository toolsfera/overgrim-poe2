import { computed, ref, shallowRef, watch } from "vue";
import { ItemRarity, type ParsedItem } from "@/parser";
import { ModifierType } from "@/parser/modifiers";
import { grantsSkill } from "../../adapters/ee2-data/skill-base";
import {
  guideAttributeHintFor,
  guideBaseFor,
  itemSlot,
} from "../../adapters/ee2-item/item-slot";
import {
  hasModTiers,
  rareInputFromItem,
} from "../../adapters/ee2-item/rare-input";
import { loadRareEstimateWeights } from "../../adapters/ext-data/load-rare-estimate-weights";
import {
  baseValue,
  defencesFor,
  type BaseValueInput,
} from "../../core/crafting/base-value";
import {
  estimateRare,
  modPoints,
  SOUGHT_AFTER_POINTS,
  type RareEstimateWeights,
} from "../../core/pricing/rare-estimate";
import { selectedBuild } from "../build-checker/selected-build";
import { priceLevel, seenPrice } from "./seen-price";
import { rememberValue, type ValueChange } from "./base-value-memory";

const RARITY: Partial<Record<ItemRarity, BaseValueInput["rarity"]>> = {
  [ItemRarity.Normal]: "normal",
  [ItemRarity.Magic]: "magic",
  [ItemRarity.Rare]: "rare",
};

/**
 * Valor da peça para a build e para o mercado (`baseValue`), refeito a cada Ctrl+E e
 * comparado com a vez anterior da mesma peça (o último mod melhorou?).
 */
export function useBaseValue(
  item: () => ParsedItem,
  usefulMods: () => number,
  openAffixes: () => { prefixes: number; suffixes: number },
  enabled: () => boolean,
) {
  const build = selectedBuild;
  const weights = shallowRef<RareEstimateWeights>();
  loadRareEstimateWeights()
    .then((result) => {
      if (result.isOk()) {
        weights.value = result.value;
      }
    })
    .catch(() => undefined);

  /** Defesas da peça (ar/ev/es) contra a dica do guia; sem dica ou sem defesa, nada. */
  function defenceFits(current: ParsedItem): boolean | undefined {
    const wanted = defencesFor(
      guideAttributeHintFor(current.category, build.value?.slots),
    );
    const has = new Set(
      [
        current.armourAR ? "ar" : "",
        current.armourEV ? "ev" : "",
        current.armourES ? "es" : "",
      ].filter(Boolean),
    );

    if (!wanted || !has.size) {
      return undefined;
    }

    return (
      wanted.size === has.size && [...wanted].every((text) => has.has(text))
    );
  }

  /** Uma base fraturada só vende se o mod preso nela for procurado. */
  function fracturedValue(current: ParsedItem): BaseValueInput["fractured"] {
    const fractured = current.newMods.filter(
      (mod) => mod.info.type === ModifierType.Fractured,
    );

    if (!fractured.length) {
      return current.isFractured ? "weak" : undefined;
    }

    const slot = itemSlot(current);
    const sought = fractured.some(
      ({ info }) =>
        weights.value &&
        modPoints(
          { label: "", tier: info.tier, tags: info.tags },
          weights.value,
          slot,
        ) >= SOUGHT_AFTER_POINTS,
    );
    return sought ? "sought" : "weak";
  }

  const price = computed(() => seenPrice(item()));
  const value = computed(() => {
    if (!enabled()) {
      return undefined;
    }

    const current = item();
    const rarity = current.rarity ? RARITY[current.rarity] : undefined;

    if (!rarity) {
      return undefined;
    }

    const guideBase = guideBaseFor(current.category, build.value?.slots);
    const open = openAffixes();
    return baseValue({
      rarity,
      itemLevel: current.itemLevel,
      quality: current.quality,
      canCraft: !current.isCorrupted && !current.isUnmodifiable,
      fractured: fracturedValue(current),
      seenPrice: price.value && priceLevel(price.value.divines),
      guideBase:
        Boolean(guideBase) &&
        guideBase!.toLowerCase() === current.info.refName.toLowerCase(),
      grantsSkill: grantsSkill(current.info),
      defenceFits: build.value ? defenceFits(current) : undefined,
      openPrefixes: open.prefixes,
      openSuffixes: open.suffixes,
      usefulMods: usefulMods(),
      rareVerdict:
        rarity === "rare" && weights.value && hasModTiers(current)
          ? estimateRare(rareInputFromItem(current), weights.value).verdict
          : undefined,
      topItemLevel: weights.value?.openAffixMinItemLevel ?? 75,
    });
  });

  /** Mods que contam para "o último mod mudou algo". */
  const modCount = computed(
    () =>
      item().newMods.filter(
        (mod) =>
          mod.info.type !== ModifierType.Pseudo &&
          mod.info.type !== ModifierType.Implicit,
      ).length,
  );

  const change = ref<ValueChange>();
  watch(
    () => [value.value?.build, value.value?.market, modCount.value] as const,
    ([buildLevel, marketLevel, mods]) => {
      if (!buildLevel || !marketLevel) {
        change.value = undefined;
        return;
      }

      const current = item();
      const key = `${current.info.refName}|${current.itemLevel ?? 0}`;
      change.value = rememberValue(key, {
        mods,
        build: buildLevel,
        market: marketLevel,
      });
    },
    { immediate: true },
  );

  return { value, change, price };
}
