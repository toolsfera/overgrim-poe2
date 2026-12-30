import { computed, reactive, ref, watch, type Ref } from "vue";
import { cleanEffect } from "../../adapters/ee2-data/clean-text";
import { AppConfig } from "../../adapters/ee2/config";
import type { ItemCheckWidget } from "../../adapters/ee2/overlay";
import {
  buildSearch,
  propertyFragment,
  statFragment,
  tierFragment,
} from "../../core/search/game-search";
import type { SearchBlocks } from "../../core/search/search-blocks";
import { buildDangerRules } from "../../core/waystone/evaluate-waystone";
import { selectActivePresets } from "../../core/waystone/settings";
import type { WaystonePreset } from "../../core/waystone/types";
import { loadWaystoneData } from "../../adapters/ext-data/load-waystone-data";
import { getWaystoneSettings } from "../../adapters/ee2-config/waystone-settings";
import {
  baseNameTemplate,
  clientLabel,
  statLine,
} from "../../adapters/ee2-data/search-text";

export interface WayState {
  tierOn: boolean;
  tierMin: number;
  tierMax: number;
  props: Record<string, { on: boolean; min: number }>;
  corrupted: "any" | "yes" | "no";
  exclude: string[];
}

/** As pedras-guia: o que foi marcado, os perigos da build e o texto da busca. */
export function useWaystoneSearch(blocks: Ref<SearchBlocks | null>) {
  const presets = ref<WaystonePreset[]>([]);
  /** Todos os mods de pedra-guia conhecidos, para a exclusão não pegar outro mod. */
  const knownMods = ref<string[]>([]);
  const way = reactive<WayState>({
    tierOn: false,
    tierMin: 13,
    tierMax: 16,
    props: {},
    corrupted: "any",
    exclude: [],
  });

  loadWaystoneData()
    .then((result) =>
      result.match(
        (data) => {
          presets.value = data.presets;
          knownMods.value = [
            ...data.presets.flatMap((preset) =>
              preset.mods.map((mod) => mod.statRef),
            ),
            ...Object.keys(data.weights.value.mods),
          ];
        },
        () => undefined,
      ),
    )
    .catch(() => undefined);

  const labelOf = (key: string) => clientLabel(key)?.replace(/:\s*$/, "");
  const allLabels = computed(() =>
    blocks.value
      ? [
          ...blocks.value.waystone.properties.map((property) => property.label),
          ...blocks.value.waystone.otherLabels,
        ]
          .map((key) => clientLabel(key))
          .filter((text): text is string => Boolean(text))
      : [],
  );
  const properties = computed(() =>
    (blocks.value?.waystone.properties ?? []).map((property) => ({
      id: property.id,
      label: labelOf(property.label),
      raw: clientLabel(property.label),
    })),
  );

  /** Perigos da build atual (presets do avaliador e ajustes do jogador). */
  const dangers = computed(() => {
    const maps = AppConfig<ItemCheckWidget>("item-check")?.maps;

    if (!maps || !presets.value.length) {
      return [];
    }

    const settings = getWaystoneSettings(maps);
    const rules = buildDangerRules(
      selectActivePresets(presets.value, settings),
      settings.overrides,
    );
    const list = [...rules.entries()]
      .map(([statRef, rule]) => ({
        statRef,
        rule,
        text: statLine(statRef)?.text,
      }))
      .filter((data): data is typeof data & { text: string } =>
        Boolean(data.text),
      );
    const texts = [...new Set(knownMods.value)]
      .map((ref) => statLine(ref)?.text)
      .filter((text): text is string => Boolean(text));
    return list
      .map((data) => ({
        statRef: data.statRef,
        decision: data.rule.decision,
        text: cleanEffect(data.text).replace(/#/g, "X"),
        fragment: statFragment(data.text, [
          ...texts.filter((text) => text !== data.text),
          ...allLabels.value,
        ]),
        strong: data.rule.decision === "deadly" || data.rule.severity >= 2,
        severity: data.rule.decision === "deadly" ? 4 : data.rule.severity,
      }))
      .sort(
        (left, right) =>
          right.severity - left.severity || left.text.localeCompare(right.text),
      );
  });

  function excludeStrong() {
    way.exclude = dangers.value
      .filter((danger) => danger.strong)
      .map((danger) => danger.statRef);
  }

  // Marca os fatais e os avisos fortes quando a lista chega.
  watch(
    () => dangers.value.map((danger) => danger.statRef).join("\n"),
    excludeStrong,
    {
      immediate: true,
    },
  );
  /** Os que valem a pena olhar ficam à vista; os leves, recolhidos. */
  const dangerGroups = computed(() =>
    [true, false]
      .map((strong) => {
        const list = dangers.value.filter((danger) => danger.strong === strong);
        return {
          strong,
          list,
          excluded: list.filter((data) => way.exclude.includes(data.statRef))
            .length,
        };
      })
      .filter((group) => group.list.length),
  );
  const excludedCount = computed(
    () =>
      dangers.value.filter((danger) => way.exclude.includes(danger.statRef))
        .length,
  );

  function toggleExclude(statRef: string) {
    way.exclude = way.exclude.includes(statRef)
      ? way.exclude.filter((text) => text !== statRef)
      : [...way.exclude, statRef];
  }

  const waystoneSearch = computed(() => {
    const currentBlocks = blocks.value;

    if (!currentBlocks) {
      return "";
    }

    const include: string[] = [];

    if (way.tierOn) {
      const template = baseNameTemplate(currentBlocks.waystone.baseName);
      const low = Math.max(1, Math.min(way.tierMin || 1, way.tierMax || 16));
      const high = Math.min(16, Math.max(way.tierMin || 1, way.tierMax || 16));

      if (template) {
        include.push(tierFragment(template, low, high));
      }
    }

    for (const property of properties.value) {
      const state = way.props[property.id];

      if (!state?.on || !property.raw) {
        continue;
      }

      include.push(
        propertyFragment(
          property.raw,
          allLabels.value.filter((label) => label !== property.raw),
          state.min || 0,
        ),
      );
    }

    const corrupted = clientLabel("CORRUPTED")?.toLowerCase();
    const extra =
      corrupted && way.corrupted !== "any"
        ? [`"${way.corrupted === "no" ? "!" : ""}${corrupted}"`]
        : [];
    return buildSearch({
      include,
      mode: "all",
      extra,
      exclude: dangers.value
        .filter((danger) => way.exclude.includes(danger.statRef))
        .map((danger) => danger.fragment),
    });
  });

  return {
    way,
    properties,
    dangers,
    dangerGroups,
    excludeStrong,
    excludedCount,
    toggleExclude,
    waystoneSearch,
  };
}

type WaystoneSearch = ReturnType<typeof useWaystoneSearch>;
export type WaystoneProperty = WaystoneSearch["properties"]["value"][number];
export type WaystoneDanger = WaystoneSearch["dangers"]["value"][number];
export type DangerGroup = WaystoneSearch["dangerGroups"]["value"][number];
