import { computed, ref, type Ref } from "vue";
import type { ModTierData } from "../../core/crafting/mod-tiers";
import {
  bestAvailable,
  groupHasStats,
  modsForBase,
  type ModGroup,
} from "../../core/crafting/mods-by-base";
import {
  matchesSearch,
  searchHaystack,
  searchTerms,
} from "../../core/crafting/guide-search";
import {
  MOD_THEMES,
  modTheme,
  type ModTheme,
} from "../../core/crafting/base-pools";
import { priorityFor } from "../../core/build-plan/slot-priorities";
import { tierModText } from "../../adapters/ee2-data/crafting-text";
import { guidePrioritiesFor } from "../../adapters/ee2-item/item-slot";
import { selectedBuild } from "../build-checker/selected-build";
import type { IconName } from "../icons/icons";
import { useExtI18n } from "../i18n";
import type { ModGroupView } from "./ModGroupRow.vue";
import { modsByBaseState as state } from "./mods-by-base-store";

/** Níveis em que tiers importantes abrem; acima do último não abre mais nenhum. */
const TOP_LEVEL = 82;
const LEVEL_STEPS = [65, 75, TOP_LEVEL];
/** Depois de qualquer prioridade do guia. */
const GUIDE_END = 100;
const THEME_ICONS: Record<ModTheme, IconName> = {
  minions: "spirit",
  resistances: "armour",
  attributes: "attributes",
  defences: "helmet",
  life: "life",
  damage: "damage",
  other: "more",
};

/** Os mods da base no nível escolhido, em prefixos e sufixos, filtrados e ordenados. */
export function useModColumns(
  data: Ref<ModTierData | null>,
  query: Ref<string>,
  itemClass: Ref<string>,
) {
  const { t } = useExtI18n();

  const build = computed(() => selectedBuild.value);
  /** O que o guia procura neste tipo de peça, para esses mods virem primeiro. */
  const priorities = computed(() =>
    guidePrioritiesFor(itemClass.value, build.value?.slots),
  );
  const levelTabs = computed(() => {
    const own = build.value?.character.level;
    const steps = LEVEL_STEPS.filter((n) => !own || n > own);
    return [...(own ? [own] : []), ...steps].map((value) => ({
      value,
      label: String(value),
      hint:
        value === own
          ? t("crafting.mods.level_own")
          : value === TOP_LEVEL
            ? t("crafting.mods.level_top")
            : undefined,
    }));
  });

  const level = computed(() =>
    Math.min(100, Math.max(1, Math.floor(state.itemLevel || 1))),
  );
  const mods = computed(() =>
    data.value
      ? modsForBase(data.value, state.base, level.value)
      : { prefixes: [], suffixes: [] },
  );

  function view(
    g: ModGroup,
  ): Omit<ModGroupView, "side"> & { haystack: string; theme: ModTheme } {
    const best = bestAvailable(g, level.value);
    const shown = tierModText((best ?? g.tiers[g.tiers.length - 1]).text);
    const tiers = g.tiers.map((tier, i) => ({
      id: tier.id,
      rank: i + 1,
      level: tier.level,
      fits: tier.level <= level.value,
      text: tierModText(tier.text).text,
    }));
    const rank = best ? g.tiers.indexOf(best) + 1 : 0;
    return {
      key: g.key,
      available: g.available > 0,
      text: shown.text,
      translated: shown.translated,
      rankLabel: t("crafting.mods.tier_of", {
        rank,
        total: g.tiers.length,
      }),
      icon: THEME_ICONS[modTheme(g.tiers[0].text)],
      lockedLabel: t("crafting.mods.from_level", [
        g.tiers[g.tiers.length - 1].level,
      ]),
      onItem: state.highlight.length
        ? groupHasStats(g, state.highlight)
        : false,
      guideRank: priorityFor(
        g.tiers[0].text.replace(" / ", "\n"),
        priorities.value,
      )?.rank,
      theme: modTheme(g.tiers[0].text),
      tiers,
      haystack: searchHaystack([shown.text, ...g.tiers.map((x) => x.text)]),
    };
  }

  const terms = computed(() => searchTerms(query.value));
  const theme = ref<ModTheme | "guide" | null>(null);
  const matching = (list: ModGroup[]) =>
    list.map(view).filter((g) => matchesSearch(g.haystack, terms.value));
  const themed = (g: ReturnType<typeof view>) =>
    activeTheme.value === null ||
    (activeTheme.value === "guide"
      ? g.guideRank !== undefined
      : g.theme === activeTheme.value);
  const found = computed(() => ({
    prefixes: matching(mods.value.prefixes),
    suffixes: matching(mods.value.suffixes),
  }));
  const allFound = computed(() => [
    ...found.value.prefixes,
    ...found.value.suffixes,
  ]);
  /** Só os assuntos que esta base tem; o do guia vem na frente. */
  const themeTabs = computed(() => {
    const count = (test: (g: ReturnType<typeof view>) => boolean) =>
      allFound.value.filter(test).length;
    const guided = count((g) => g.guideRank !== undefined);
    return [
      { value: null, label: t("crafting.mods.theme.all"), icon: undefined },
      ...(guided
        ? [
            {
              value: "guide" as const,
              label: t("crafting.mods.theme.guide"),
              icon: "star" as const,
              count: guided,
            },
          ]
        : []),
      ...MOD_THEMES.map((id) => ({
        value: id,
        label: t(`crafting.mods.theme.${id}`),
        icon: THEME_ICONS[id],
        count: count((g) => g.theme === id),
      })).filter((tab) => tab.count),
    ];
  });
  /** Trocar de peça pode sumir com o assunto escolhido: volta a mostrar tudo. */
  const activeTheme = computed(() =>
    themeTabs.value.some((tab) => tab.value === theme.value)
      ? theme.value
      : null,
  );

  /** Os do item checado, depois os do guia pela ordem dele, depois por assunto. */
  const rank = (g: ReturnType<typeof view>) =>
    g.onItem ? 0 : (g.guideRank ?? GUIDE_END + MOD_THEMES.indexOf(g.theme));
  function column(
    id: "prefix" | "suffix",
    title: string,
    list: Array<ReturnType<typeof view>>,
  ) {
    const shown = list
      .filter(themed)
      .map((g) => ({ ...g, side: id }))
      .sort((a, b) => rank(a) - rank(b));
    return {
      id,
      title,
      hint: t(`crafting.mods.hint_${id}`),
      groups: shown.filter((g) => g.available),
      locked: shown.filter((g) => !g.available),
    };
  }
  const columns = computed(() => [
    column("prefix", t("crafting.mods.prefixes"), found.value.prefixes),
    column("suffix", t("crafting.mods.suffixes"), found.value.suffixes),
  ]);
  const resultCount = computed(() =>
    columns.value.reduce((n, c) => n + c.groups.length + c.locked.length, 0),
  );

  return {
    levelTabs,
    level,
    terms,
    theme,
    activeTheme,
    themeTabs,
    columns,
    resultCount,
  };
}

export type ModColumn = ReturnType<
  typeof useModColumns
>["columns"]["value"][number];
