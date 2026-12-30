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
    .then((r) =>
      r.match(
        (data) => {
          presets.value = data.presets;
          knownMods.value = [
            ...data.presets.flatMap((p) => p.mods.map((m) => m.statRef)),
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
          ...blocks.value.waystone.properties.map((p) => p.label),
          ...blocks.value.waystone.otherLabels,
        ]
          .map((k) => clientLabel(k))
          .filter((l): l is string => Boolean(l))
      : [],
  );
  const properties = computed(() =>
    (blocks.value?.waystone.properties ?? []).map((p) => ({
      id: p.id,
      label: labelOf(p.label),
      raw: clientLabel(p.label),
    })),
  );

  /** Perigos da build atual (presets do avaliador e ajustes do jogador). */
  const dangers = computed(() => {
    const maps = AppConfig<ItemCheckWidget>("item-check")?.maps;
    if (!maps || !presets.value.length) return [];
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
      .filter((d): d is typeof d & { text: string } => Boolean(d.text));
    const texts = [...new Set(knownMods.value)]
      .map((ref) => statLine(ref)?.text)
      .filter((x): x is string => Boolean(x));
    return list
      .map((d) => ({
        statRef: d.statRef,
        decision: d.rule.decision,
        text: cleanEffect(d.text).replace(/#/g, "X"),
        fragment: statFragment(d.text, [
          ...texts.filter((x) => x !== d.text),
          ...allLabels.value,
        ]),
        strong: d.rule.decision === "deadly" || d.rule.severity >= 2,
        severity: d.rule.decision === "deadly" ? 4 : d.rule.severity,
      }))
      .sort((a, b) => b.severity - a.severity || a.text.localeCompare(b.text));
  });

  function excludeStrong() {
    way.exclude = dangers.value.filter((d) => d.strong).map((d) => d.statRef);
  }
  // Marca os fatais e os avisos fortes quando a lista chega.
  watch(() => dangers.value.map((d) => d.statRef).join("\n"), excludeStrong, {
    immediate: true,
  });
  /** Os que valem a pena olhar ficam à vista; os leves, recolhidos. */
  const dangerGroups = computed(() =>
    [true, false]
      .map((strong) => {
        const list = dangers.value.filter((d) => d.strong === strong);
        return {
          strong,
          list,
          excluded: list.filter((d) => way.exclude.includes(d.statRef)).length,
        };
      })
      .filter((group) => group.list.length),
  );
  const excludedCount = computed(
    () => dangers.value.filter((d) => way.exclude.includes(d.statRef)).length,
  );
  function toggleExclude(statRef: string) {
    way.exclude = way.exclude.includes(statRef)
      ? way.exclude.filter((s) => s !== statRef)
      : [...way.exclude, statRef];
  }

  const waystoneSearch = computed(() => {
    const b = blocks.value;
    if (!b) return "";
    const include: string[] = [];
    if (way.tierOn) {
      const template = baseNameTemplate(b.waystone.baseName);
      const lo = Math.max(1, Math.min(way.tierMin || 1, way.tierMax || 16));
      const hi = Math.min(16, Math.max(way.tierMin || 1, way.tierMax || 16));
      if (template) include.push(tierFragment(template, lo, hi));
    }
    for (const p of properties.value) {
      const state = way.props[p.id];
      if (!state?.on || !p.raw) continue;
      include.push(
        propertyFragment(
          p.raw,
          allLabels.value.filter((l) => l !== p.raw),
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
        .filter((d) => way.exclude.includes(d.statRef))
        .map((d) => d.fragment),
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
