<template>
  <div class="ext-theme ext-ur">
    <ExtBanner
      art="unique-ranking"
      :title="t('uniques.name')"
      :intro="t('uniques.intro')"
    />

    <p v-if="error" class="ext-ur__error">
      {{ t("uniques.load_error", [error]) }}
    </p>
    <p v-else-if="slow" class="ext-ur__muted">{{ t("uniques.loading") }}</p>

    <template v-if="ranking && snapshot">
      <p v-if="!usesLive && otherLeague" class="ext-ur__warn">
        {{ t("uniques.other_league", { league: snapshot.league }) }}
      </p>

      <div class="ext-ur__filters">
        <ExtTabs v-model="view" nav :tabs="viewTabs" />
        <GuideSearch
          v-model="query"
          guide="ranking"
          :results="filtered.length"
        />
      </div>
      <div class="ext-ur__filters">
        <ExtTabs
          :model-value="category"
          :tabs="categoryTabs"
          @update:model-value="$emit('update:category', $event)"
        />
        <div
          class="ext-ur__tier-chips"
          role="group"
          :aria-label="t('uniques.col.tier')"
        >
          <button
            v-for="tt in tierTabs"
            :key="String(tt.value)"
            type="button"
            class="ext-chip ext-ur__tier-chip"
            :aria-pressed="tier === tt.value"
            @click="tier = tt.value"
          >
            {{ tt.label }}
          </button>
        </div>
      </div>
      <p v-if="view === 'build'" class="ext-ur__muted">
        {{ t("uniques.view_hint.build") }}
      </p>

      <div v-if="rows.length" class="ext-ur__layout">
        <table class="ext-table ext-ur__table">
          <thead>
            <tr>
              <th
                v-for="col in COLUMNS"
                :key="col.key"
                :class="{ 'ext-table__num': col.numeric }"
                :aria-sort="ariaSort(col.key)"
              >
                <ExtSortHeader
                  :sort="sort"
                  :k="col.key"
                  :label="t(col.label)"
                  @sort="sortBy"
                />
              </th>
            </tr>
          </thead>
          <tbody>
            <template v-for="row in rows" :key="row.name">
              <tr
                class="ext-table__pick"
                :data-on="row.name === shown?.name"
                @click="select(row.name)"
              >
                <td>
                  <span
                    :class="`ext-ur__tier ext-ur__tier--${row.tier}`"
                    :title="t(`uniques.tier_hint.${row.tier}`)"
                    >{{ row.tier }}</span
                  >
                </td>
                <td>
                  <button
                    type="button"
                    class="ext-ur__item"
                    :aria-pressed="row.name === shown?.name"
                  >
                    <ExtSlot size="2.75rem" :image="row.icon" icon="gem" />
                    <span>
                      <span class="ext-ur__name">{{ row.label }}</span>
                      <span class="ext-ur__base">
                        <template v-if="row.label !== row.name"
                          >{{ row.name }}, </template
                        >{{ row.base }}</span
                      >
                    </span>
                    <ExtBadge
                      v-if="row.fit.worn"
                      tone="good"
                      :label="t('uniques.badge.worn')"
                    />
                    <ExtBadge
                      v-else-if="row.fit.guideFrom !== undefined"
                      tone="gold"
                      icon="star"
                      :label="t('uniques.badge.guide')"
                    />
                    <ExtBadge
                      v-else-if="row.fit.fits"
                      icon="person"
                      :label="t('uniques.badge.fits', [row.fit.matches.length])"
                    />
                  </button>
                </td>
                <td :class="`ext-table__num ext-ur__trend--${row.trendSign}`">
                  {{ row.trend }}
                </td>
                <td class="ext-table__num">
                  <ExtIcon
                    name="warning"
                    v-if="row.thin"
                    class="ext-ur__thin"
                    :title="t('uniques.thin')"
                    :aria-label="t('uniques.thin')"
                  />
                  {{ row.listings }}
                </td>
                <td class="ext-table__num" @click.stop>
                  <PriceCell
                    :item="row.name"
                    kind="unique"
                    :divines="row.divine"
                  />
                </td>
              </tr>
              <!-- Janela estreita: a ficha abre embaixo da linha. -->
              <tr
                v-if="row.name === selected"
                class="ext-table__aside ext-ur__inline"
              >
                <td colspan="5"><UniqueDetail :row="row" /></td>
              </tr>
            </template>
          </tbody>
        </table>
        <aside v-if="shown" class="ext-ur__detail">
          <UniqueDetail :key="shown.name" :row="shown" />
        </aside>
      </div>
      <ExtEmptyState
        v-else
        scene="uniques"
        :headline="t('empty_state.uniques_headline')"
        :title="t(noBuild ? 'uniques.need_build' : 'uniques.empty')"
        :description="noBuild ? undefined : t('empty_state.search_description')"
      >
        <ExtButton
          v-if="noBuild && openWidget"
          small
          variant="primary"
          icon="person"
          :label="t('empty_state.uniques_open_build')"
          @click="openWidget('ext-build-checker')"
        />
        <ExtButton
          v-else-if="query.trim()"
          small
          variant="ghost"
          icon="close"
          :label="t('empty_state.clear_search')"
          @click="query = ''"
        />
      </ExtEmptyState>

      <ExtButton
        v-if="filtered.length > limit"
        class="ext-ur__more"
        @click="limit += PAGE"
        :label="t('uniques.show_more', [filtered.length - limit])"
      />
      <p class="ext-ur__muted">{{ sourceText }}</p>
      <ExtFold
        v-if="unpriced.length"
        class="ext-ur__unpriced"
        :label="t('uniques.unpriced', unpriced.length)"
      >
        <p class="ext-ur__muted">{{ t("uniques.unpriced_hint") }}</p>
        <p class="ext-ur__unpriced-list">{{ unpriced.join(", ") }}</p>
      </ExtFold>
    </template>
  </div>
</template>

<script lang="ts">
import type { IconName } from "../icons/icons";
import {
  computed,
  defineComponent,
  ref,
  watch,
  type PropType,
  toRef,
} from "vue";
import { guideQueries } from "../crafting/guide-query-store";
import GuideSearch from "../crafting/GuideSearch.vue";
import { DateTime } from "luxon";
import { useLeagues } from "@/web/background/Leagues";
import type { RankedUnique, UniqueCategory } from "../../core/uniques/ranking";
import { useSlowFlag } from "../composables/use-slow-flag";
import { formatNumber, useExtI18n } from "../i18n";
import { formatChange, formatUniquePrice } from "./format";
import { localBaseName } from "../../adapters/ee2-data/known-uniques";
import { useUniqueRanking } from "./use-unique-ranking";
import type { UniqueModLineView } from "./UniqueModLine.vue";
import UniqueDetail, { type UniqueRow } from "./UniqueDetail.vue";
import { useUniqueFit } from "./use-unique-fit";
import { selectedBuild } from "../build-checker/selected-build";
import PriceCell from "../trade/PriceCell.vue";
import type {
  UniqueModLine as ModLineData,
  UniqueMods,
} from "../../core/uniques/unique-mods";
import { loadUniqueMods } from "../../adapters/ext-data/load-crafting-data";
import { tierModText } from "../../adapters/ee2-data/crafting-text";
import { useOpenWidget } from "../composables/use-open-widget";
import {
  ExtBadge,
  ExtBanner,
  ExtButton,
  ExtEmptyState,
  ExtFold,
  ExtIcon,
  ExtSlot,
  ExtSortHeader,
  ExtTabs,
} from "../components";
import { useSort } from "../composables/sort";

const PAGE = 100;
const TIERS = ["S", "A", "B", "C", "D"] as const;
const COLUMNS = [
  { key: "tier", label: "uniques.col_tier", numeric: false },
  { key: "name", label: "uniques.col_item", numeric: false },
  { key: "trend", label: "uniques.col_trend", numeric: true },
  { key: "listings", label: "uniques.col_listings", numeric: true },
  { key: "price", label: "uniques.col_price", numeric: true },
] as const;
const CATEGORY_ICONS: Record<UniqueCategory, IconName> = {
  weapon: "weapon",
  armour: "body",
  accessory: "ring",
  jewel: "gem",
  flask: "flask",
  charm: "edit",
  relic: "relic",
  tablet: "tablet",
};
/** "Subindo": alta de verdade, com anúncios bastantes para o preço significar algo. */
const RISING = 10;
const GUIDE_WEIGHT = 100;
type View = "all" | "build" | "rising";
const CATEGORIES: UniqueCategory[] = [
  "weapon",
  "armour",
  "accessory",
  "jewel",
  "flask",
  "charm",
  "relic",
  "tablet",
];

/** Busca sem acento e sem caixa: "eter" acha "Éter". */
function fold(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

/**
 * Ranking de todos os únicos pelo mercado: preço com desconto por pouca liquidez,
 * tier, anúncios e tendência de 7 dias. Os nomes saem no idioma do jogo.
 * Refaz a conta (com os preços ao vivo do momento) sempre que `active` liga.
 */
export default defineComponent({
  name: "ExtUniqueRankingPanel",
  components: {
    ExtFold,
    ExtIcon,
    ExtBadge,
    ExtBanner,
    ExtButton,
    ExtEmptyState,
    ExtSlot,
    ExtSortHeader,
    ExtTabs,
    GuideSearch,
    PriceCell,
    UniqueDetail,
  },
  props: {
    active: { type: Boolean, default: true },
    category: {
      type: String as PropType<string | null>,
      default: null,
    },
  },
  emits: ["update:category"],
  setup(props, { emit }) {
    const { t, locale } = useExtI18n();
    const { snapshot, ranking, catalog, error, usesLive, refresh, localName } =
      useUniqueRanking();

    const busy = ref(false);
    const slow = useSlowFlag(busy);
    const query = toRef(guideQueries, "ranking");
    const openWidget = useOpenWidget();
    const limit = ref(PAGE);

    // Mods de cada único (PoB); sem o arquivo, o ranking segue sem eles.
    const uniqueMods = ref<Map<string, UniqueMods>>(new Map());
    loadUniqueMods()
      .then((r) => r.map((m) => (uniqueMods.value = m)))
      .catch(() => undefined);
    const modView = (l: ModLineData): UniqueModLineView => ({
      ...tierModText(l.text),
      variant: l.variant,
    });
    const modsCache = new Map<string, ReturnType<typeof viewMods>>();
    function viewMods(u: UniqueMods) {
      const implicits = u.implicits.map(modView);
      // Linhas que só valem numa das escolhas do item vão para um bloco à parte.
      const mods = u.mods.filter((l) => !l.variant).map(modView);
      const variants = u.mods
        .filter((l) => l.variant)
        .map((l) => {
          const view = modView(l);
          // "Legacy of Ruby (Legacy of Ruby)": o nome da variante repete a linha.
          return l.variant === l.text ? { ...view, variant: null } : view;
        });
      const all = [...u.implicits, ...u.mods].map((l) => l.text);
      return {
        implicits,
        mods,
        variants,
        league: u.league,
        source: u.source,
        haystack: fold(
          [
            ...all,
            ...implicits.map((l) => l.text),
            ...mods.map((l) => l.text),
          ].join("\n"),
        ),
      };
    }
    function modsOf(name: string) {
      const u = uniqueMods.value.get(name);
      if (!u) return undefined;
      let view = modsCache.get(name);
      if (!view) {
        view = viewMods(u);
        modsCache.set(name, view);
      }
      return view;
    }

    const view = ref<View>("all");
    const tier = ref<string | null>(null);
    const selected = ref<string>();
    /** Clicar de novo na mesma linha fecha a ficha de baixo. */
    const select = (name: string) =>
      (selected.value = selected.value === name ? undefined : name);
    const fitOf = useUniqueFit(uniqueMods);

    watch(
      () => props.active,
      (active) => {
        if (!active) return;
        busy.value = true;
        refresh()
          .catch((e: unknown) => (error.value = String(e)))
          .finally(() => (busy.value = false));
      },
      { immediate: true },
    );
    watch([query, view, tier, () => props.category], () => {
      limit.value = PAGE;
      selected.value = undefined;
    });
    watch(
      () => guideQueries.rankingReset,
      () => {
        emit("update:category", null);
        view.value = "all";
        tier.value = null;
      },
    );

    const otherLeague = computed(() => {
      const selected = useLeagues().selectedId.value;
      return (
        snapshot.value !== null &&
        selected !== undefined &&
        selected !== snapshot.value.league
      );
    });

    const sourceText = computed(() => {
      if (!snapshot.value) return "";
      const when =
        DateTime.fromISO(snapshot.value.fetchedAt).toRelative() ??
        snapshot.value.fetchedAt;
      const base = t("uniques.source", {
        league: snapshot.value.league,
        when,
      });
      return usesLive.value
        ? `${base} ${t("uniques.source_live", { when })}`
        : base;
    });

    const categories = computed(() => {
      const present = new Set(ranking.value?.ranked.map((u) => u.category));
      return CATEGORIES.filter((c) => present.has(c));
    });

    const fits = computed(
      () =>
        new Map(
          (ranking.value?.ranked ?? []).map((u) => [
            u.name,
            fitOf(u.name, u.reference.base),
          ]),
        ),
    );
    const inView = (u: RankedUnique) => {
      if (view.value === "build") return fits.value.get(u.name)?.fits ?? false;
      if (view.value === "rising") {
        return (u.reference.change7d ?? 0) >= RISING && !u.thin;
      }
      return true;
    };
    const filtered = computed(() => {
      const list = (ranking.value?.ranked ?? []).filter(inView);
      const category = props.category;
      const needle = fold(query.value.trim());
      return list.filter(
        (u) =>
          (!category || u.category === category) &&
          (!tier.value || u.tier === tier.value) &&
          (!needle ||
            fold(u.name).includes(needle) ||
            fold(localName(u.name)).includes(needle) ||
            (modsOf(u.name)?.haystack.includes(needle) ?? false)),
      );
    });

    const { sort, sorted, sortBy, ariaSort } = useSort(
      filtered,
      {
        tier: { value: (u) => u.rank },
        fit: { value: (u) => fitScore(u.name), first: "desc" },
        name: { value: (u) => localName(u.name) },
        price: { value: (u) => u.divine, first: "desc" },
        listings: { value: (u) => u.listings, first: "desc" },
        trend: { value: (u) => u.reference.change7d, first: "desc" },
      },
      { key: "tier", direction: "asc" },
    );
    /** Os que o guia usa valem mais que qualquer coincidência de mods. */
    function fitScore(name: string): number {
      const fit = fits.value.get(name);
      if (!fit) return 0;
      return (
        fit.matches.length +
        (fit.worn ? GUIDE_WEIGHT : 0) +
        (fit.guideFrom === undefined ? 0 : GUIDE_WEIGHT)
      );
    }
    // Cada visão tem a ordem que responde à pergunta dela.
    watch(view, (value) => {
      sort.key =
        value === "build" ? "fit" : value === "rising" ? "trend" : "tier";
      sort.direction = value === "all" ? "asc" : "desc";
    });

    const rows = computed((): UniqueRow[] => {
      const rates = snapshot.value?.rates ?? {};
      const lang = locale.value;
      return sorted.value.slice(0, limit.value).map((u) => {
        const change = u.reference.change7d;
        const others = u.others.map(
          (o) =>
            `${localBaseName(o.base)}${o.corrupted ? ` (${t("uniques.corrupted")})` : ""}: ${formatUniquePrice(o.divine, rates, t, lang)}`,
        );
        return {
          rank: u.rank,
          name: u.name,
          tier: u.tier,
          label: localName(u.name),
          base: localBaseName(u.reference.base),
          icon: catalog.value?.icon.get(u.name),
          mods: modsOf(u.name),
          divine: u.divine,
          fit: fits.value.get(u.name)!,
          listings: formatNumber(u.listings, lang),
          thin: u.thin,
          trend:
            change === undefined
              ? t("uniques.no_trend")
              : formatChange(change, lang),
          trendSign:
            change === undefined || Math.round(change) === 0
              ? "flat"
              : change > 0
                ? "up"
                : "down",
          othersText: others.length
            ? t("uniques.others", [others.join("; ")])
            : undefined,
        };
      });
    });

    const unpriced = computed(() =>
      (ranking.value?.unpriced ?? [])
        .map((u) => localName(u.name))
        .sort((a, b) => a.localeCompare(b)),
    );

    const shown = computed(
      () =>
        rows.value.find((row) => row.name === selected.value) ?? rows.value[0],
    );
    const viewTabs = computed(() =>
      (
        [
          ["all", "coins"],
          ["build", "person"],
          ["rising", "trend-up"],
        ] as const
      ).map(([value, icon]) => ({
        value,
        icon,
        label: t(`uniques.view.${value}`),
        hint: t(`uniques.view_hint.${value}`),
      })),
    );
    const categoryTabs = computed(() => [
      { value: null, label: t("uniques.all_categories") },
      ...categories.value.map((id) => ({
        value: id,
        icon: CATEGORY_ICONS[id],
        label: t(`uniques.category.${id}`),
      })),
    ]);
    const tierTabs = computed(() => [
      { value: null, label: t("uniques.all_tiers") },
      ...TIERS.map((id) => ({
        value: id,
        label: id,
        hint: t(`uniques.tier_hint.${id}`),
      })),
    ]);

    return {
      t,
      PAGE,
      snapshot,
      ranking,
      error,
      usesLive,
      otherLeague,
      slow,
      query,
      openWidget,
      limit,
      sourceText,
      view,
      viewTabs,
      tier,
      tierTabs,
      categoryTabs,
      COLUMNS,
      selected,
      select,
      shown,
      noBuild: computed(() => view.value === "build" && !selectedBuild.value),
      filtered,
      sort,
      sortBy,
      ariaSort,
      rows,
      unpriced,
    };
  },
});
</script>

<style scoped>
.ext-ur {
  padding: var(--ext-space-3);
  background: var(--ext-panel-surface);
  container-type: inline-size;
}
.ext-ur__muted {
  margin: var(--ext-space-2) 0;
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-ur__warn {
  margin: var(--ext-space-1) 0;
  color: var(--ext-verdict-caution);
  font-size: 0.8125rem;
}
.ext-ur__error {
  color: var(--ext-verdict-skip);
  font-size: 0.875rem;
}
.ext-ur__filters {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-2) var(--ext-space-4);
  margin: var(--ext-space-2) 0;
}
.ext-ur__filters :deep(.ext-gsearch) {
  flex: 1 1 14rem;
}
.ext-ur__tier-chips {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-1);
}
.ext-ur__tier-chip {
  height: var(--ext-control);
  padding: 0 var(--ext-control-sm-pad);
  font-size: var(--ext-control-sm-text);
  font-variant-numeric: tabular-nums;
}
.ext-ur__layout {
  display: grid;
  align-items: start;
  gap: var(--ext-space-4);
}
.ext-ur__detail {
  display: none;
}
.ext-ur__table th:first-child {
  width: 3.25rem;
}
.ext-ur__tier {
  display: inline-block;
  min-width: 1.5rem;
  border: 1px solid var(--ext-muted);
  border-radius: var(--ext-radius);
  color: var(--ext-muted);
  font-family: var(--ext-font-display);
  text-align: center;
}
.ext-ur__tier--S {
  border-color: var(--ext-gold);
  background: var(--ext-gold);
  color: var(--ext-bg);
}
.ext-ur__tier--A {
  border-color: var(--ext-gold);
  color: var(--ext-gold);
}
.ext-ur__tier--B {
  border-color: var(--ext-bronze);
  color: var(--ext-ink);
}
.ext-ur__tier--D {
  border-style: dashed;
}
.ext-ur__item {
  display: flex;
  align-items: center;
  gap: var(--ext-space-3);
  width: 100%;
  text-align: left;
}
.ext-ur__name {
  display: block;
  color: var(--ext-rarity-unique);
}
.ext-ur__base {
  display: block;
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-ur__thin {
  margin-right: var(--ext-space-1);
  color: var(--ext-verdict-caution);
  font-size: 0.75rem;
}
.ext-ur__trend--up {
  color: var(--ext-verdict-run);
}
.ext-ur__trend--down {
  color: var(--ext-verdict-skip);
}
.ext-ur__trend--flat {
  color: var(--ext-muted);
}
.ext-ur__more {
  width: 100%;
  margin-top: var(--ext-space-2);
}
.ext-ur__unpriced {
  font-size: 0.875rem;
}
.ext-ur__unpriced-list {
  margin: var(--ext-space-1) 0 0;
  line-height: 1.5;
}
/* Com espaço, a ficha fica ao lado e acompanha a rolagem; a lista não pula ao clicar. */
@container (min-width: 52rem) {
  .ext-ur__layout {
    grid-template-columns: minmax(0, 1fr) 24rem;
  }
  .ext-ur__detail {
    position: sticky;
    top: calc(var(--ext-sticky-top) + var(--ext-space-2));
    display: block;
  }
  .ext-ur__inline {
    display: none;
  }
}
</style>
