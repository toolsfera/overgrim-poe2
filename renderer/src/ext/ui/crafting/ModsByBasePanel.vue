<template>
  <AppWidgetLayout class="ext-theme ext-mods">
    <template #header>
      <AppWindowBanner
        art="mods-by-base"
        :title="t('crafting.mods.name')"
        :intro="t('crafting.mods.intro')"
      />
      <GameDataStale />
    </template>

    <template v-if="data && !error" #toolbar>
      <GuideSearch v-model="query" guide="mods" :results="resultCount" />
      <ItemClassPicker
        :model-value="itemClass"
        :base="state.base"
        :classes="classes"
        @update:model-value="pickClass"
        @piece="pickPiece"
      />

      <!-- A peça e o nível do item: os dois decidem tudo o que vem embaixo. -->
      <div class="ext-filters">
        <AppTabs
          v-if="pools.length > 1"
          :model-value="poolKey"
          :tabs="poolTabs"
          :label="t('reference.bases.profile')"
          @update:model-value="pickPool"
        />
        <div class="ext-mods__levels">
          {{ t("crafting.mods.item_level") }}
          <button
            v-for="lt in levelTabs"
            :key="lt.value"
            type="button"
            class="ext-chip ext-mods__lvl-chip"
            :aria-pressed="level === lt.value"
            :title="lt.hint"
            @click="state.itemLevel = lt.value"
          >
            {{ lt.label }}
          </button>
          <AppInput
            v-model.number="state.itemLevel"
            class="ext-mods__level"
            type="number"
            min="1"
            max="100"
            :aria-label="t('crafting.mods.item_level')"
          />
        </div>
      </div>
      <div class="ext-filters">
        <AppTabs
          :model-value="activeTheme"
          :tabs="themeTabs"
          :label="t('crafting.mods.theme_label')"
          @update:model-value="theme = $event"
        />
        <span class="ext-total">{{ headNote }}</span>
      </div>
    </template>

    <p v-if="error" class="ext-mods__error">
      {{ t("crafting.mods.load_error", [error]) }}
    </p>
    <template v-else-if="data">
      <AppEmptyState
        v-if="!resultCount && query.trim()"
        scene="craft"
        :headline="t('empty_state.search_headline')"
        :title="t('guides.no_results', [query.trim()])"
        :description="t('empty_state.search_description')"
      >
        <AppButton
          small
          variant="ghost"
          icon="close"
          :label="t('empty_state.clear_search')"
          @click="query = ''"
        />
      </AppEmptyState>
      <AppCatalogLayout v-else v-model:open="open">
        <div class="ext-mods__cols">
          <section v-for="col in columns" :key="col.id" class="ext-part">
            <h3 class="ext-mods__subtitle">
              {{ col.title }}
              <small>{{ col.groups.length }}</small>
              <AppIcon
                name="info"
                role="img"
                :title="col.hint"
                :aria-label="col.hint"
              />
            </h3>
            <p
              v-if="!col.groups.length && !col.locked.length"
              class="ext-mods__muted"
            >
              {{ t("crafting.mods.none") }}
            </p>
            <div class="ext-mods__list">
              <ModGroupRow
                v-for="g in col.groups"
                :key="g.key"
                :group="g"
                :selected="g === current"
                @click="pick(g)"
              />
            </div>
            <!-- Os que o nível do item ainda não deixa sair ficam fechados no fim. -->
            <AppCollapsible
              v-if="col.locked.length"
              :key="`locked-${terms.length > 0}`"
              class="ext-mods__locked"
              :open="terms.length > 0"
              icon="lock"
              :label="t('crafting.mods.locked', { n: col.locked.length })"
            >
              <div class="ext-mods__list">
                <ModGroupRow
                  v-for="g in col.locked"
                  :key="g.key"
                  :group="g"
                  :selected="g === current"
                  @click="pick(g)"
                />
              </div>
            </AppCollapsible>
          </section>
        </div>
        <template v-if="current" #sheet><ModSheet :group="current" /></template>
      </AppCatalogLayout>
    </template>

    <template v-if="openWidget && data" #footer>
      <AppButton
        icon="table"
        :label="t('crafting.mods.open_bases')"
        @click="openBases"
      />
    </template>
  </AppWidgetLayout>
</template>

<script lang="ts">
import type { IconName } from "../icons/icons";
import { computed, defineComponent, ref } from "vue";
import type { ModTierData } from "../../core/crafting/mod-tiers";
import {
  bestAvailable,
  groupHasStats,
  itemClasses,
  modsForBase,
  type ModGroup,
} from "../../core/crafting/mods-by-base";
import {
  matchesSearch,
  searchHaystack,
  searchTerms,
} from "../../core/crafting/guide-search";
import { loadModTiers } from "../../adapters/ext-data/load-crafting-data";
import {
  localItemName,
  tierModText,
} from "../../adapters/ee2-data/crafting-text";
import {
  basePools,
  MOD_THEMES,
  modTheme,
  poolDefences,
  poolElement,
  type BasePool,
  type ModTheme,
} from "../../core/crafting/base-pools";
import { priorityFor } from "../../core/build-plan/slot-priorities";
import { guidePrioritiesFor } from "../../adapters/ee2-item/item-slot";
import { selectedBuild } from "../build-checker/selected-build";
import { useOpenWidget } from "../composables/use-open-widget";
import { useExtI18n } from "../i18n";
import GameDataStale from "../game-data/GameDataStale.vue";
import ItemClassPicker from "../reference/ItemClassPicker.vue";
import { showBases } from "../reference/bases-store";
import type { WornPiece } from "../reference/use-worn-bases";
import GuideSearch from "./GuideSearch.vue";
import ModGroupRow, { type ModGroupView } from "./ModGroupRow.vue";
import ModSheet from "./ModSheet.vue";
import { useCatalog } from "../composables/use-catalog";
import { modsByBaseState as state } from "./mods-by-base-store";
import {
  AppWindowBanner,
  AppButton,
  AppCatalogLayout,
  AppEmptyState,
  AppCollapsible,
  AppIcon,
  AppInput,
  AppTabs,
  AppWidgetLayout,
} from "../components";

/** Níveis em que tiers importantes abrem; acima do último não abre mais nenhum. */
const TOP_LEVEL = 82;
const LEVEL_STEPS = [65, 75, TOP_LEVEL];
/** Grupo com até tantas bases é de peças especiais: leva o nome da base. */
const SPECIAL_POOL = 2;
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

/**
 * "Mods por base": o que pode sair numa peça. Escolhe-se a peça por ícone e o tipo de defesa, não
 * a base: bases do mesmo tipo aceitam os mesmos mods. O que o guia procura vem primeiro.
 */
export default defineComponent({
  name: "ExtModsByBasePanel",
  components: {
    AppWidgetLayout,
    GameDataStale,
    AppEmptyState,
    AppCollapsible,
    AppIcon,
    AppWindowBanner,
    AppButton,
    AppCatalogLayout,
    AppInput,
    AppTabs,
    GuideSearch,
    ItemClassPicker,
    ModGroupRow,
    ModSheet,
  },
  setup() {
    const { t } = useExtI18n();
    const data = ref<ModTierData | null>(null);
    const error = ref<string | null>(null);
    const query = ref("");

    loadModTiers()
      .then((r) =>
        r.match(
          (value) => {
            data.value = value;
            if (!value.bases[state.base]) {
              state.base =
                Object.keys(value.bases).find(
                  (b) => value.bases[b].type === "Boots",
                ) ??
                Object.keys(value.bases)[0] ??
                "";
            }
          },
          (e) => (error.value = e),
        ),
      )
      .catch((e: unknown) => (error.value = String(e)));

    const byClass = computed(() =>
      data.value ? itemClasses(data.value) : new Map<string, string[]>(),
    );
    const classes = computed(() => [...byClass.value.keys()]);
    const itemClass = computed(() => data.value?.bases[state.base]?.type ?? "");

    /** Trocar a base à mão sai do modo "item checado". */
    function setBase(base: string) {
      state.base = base;
      state.fromItem = false;
      state.highlight = [];
    }
    function pickClass(id: string) {
      const pool = data.value && basePools(data.value, id)[0];
      if (pool) setBase(pool.bases[0]);
    }
    function pickPiece(piece: WornPiece | undefined) {
      if (piece && data.value?.bases[piece.base]) setBase(piece.base);
    }

    const pools = computed(() =>
      data.value ? basePools(data.value, itemClass.value) : [],
    );
    const poolKey = computed(
      () => pools.value.find((p) => p.bases.includes(state.base))?.key,
    );
    /** O nome do grupo: o tipo de defesa, o elemento, ou a própria base quando é especial. */
    function poolLabel(pool: BasePool): string {
      const defences = poolDefences(pool);
      if (defences) {
        return defences
          .map((kind) => t(`reference.bases.stat.${kind}`))
          .join(" + ");
      }
      const element = poolElement(pool);
      if (element) return t(`crafting.mods.element.${element}`);
      if (pool.tags.includes("warstaff")) return t("crafting.mods.warstaff");
      return pool.bases.length > SPECIAL_POOL
        ? t("crafting.mods.any_base")
        : localItemName(pool.bases[0]);
    }
    const poolTabs = computed(() =>
      pools.value.map((pool) => ({
        value: pool.key,
        label: poolLabel(pool),
        hint: t("crafting.mods.pool_hint", { n: pool.bases.length }),
      })),
    );
    function pickPool(key: string) {
      const pool = pools.value.find((p) => p.key === key);
      if (pool) setBase(pool.bases[0]);
    }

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

    const { current, open, pick } = useCatalog(
      computed(() => columns.value.flatMap((c) => [...c.groups, ...c.locked])),
      (g) => `${g.side}:${g.key}`,
    );

    const headNote = computed(() =>
      state.fromItem
        ? t("crafting.mods.from_item", {
            base: localItemName(state.base),
            level: level.value,
          })
        : t("crafting.mods.head_note", {
            prefixes: columns.value[0].groups.length,
            suffixes: columns.value[1].groups.length,
            level: level.value,
          }),
    );

    const openWidget = useOpenWidget();
    function openBases() {
      showBases(itemClass.value);
      openWidget?.("ext-bases");
    }

    return {
      t,
      data,
      error,
      state,
      query,
      classes,
      itemClass,
      pickClass,
      pickPiece,
      pools,
      poolKey,
      poolTabs,
      pickPool,
      levelTabs,
      theme,
      activeTheme,
      themeTabs,
      columns,
      current,
      open,
      pick,
      resultCount,
      level,
      terms,
      headNote,
      openWidget,
      openBases,
    };
  },
});
</script>

<style scoped>
.ext-mods {
  padding: var(--ext-window-pad);
  background: var(--ext-panel-surface);
  font-size: 0.875rem;
}
.ext-mods__subtitle {
  display: flex;
  align-items: baseline;
  gap: var(--ext-space-2);
  margin: 0;
  color: var(--ext-gold);
  font: normal var(--ext-text-title) var(--ext-font-display);
}
.ext-mods__subtitle small {
  color: var(--ext-muted);
  font-size: var(--ext-text-md);
}
.ext-mods__muted {
  margin: var(--ext-space-1) 0;
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-mods__error {
  color: var(--ext-verdict-skip);
}
.ext-mods__levels {
  display: flex;
  flex-wrap: wrap;
  margin-inline-start: auto;
  align-items: center;
  gap: var(--ext-space-1) var(--ext-space-2);
  color: var(--ext-muted);
}
.ext-mods__lvl-chip {
  height: var(--ext-control);
  padding: 0 var(--ext-control-sm-pad);
  font-size: var(--ext-control-sm-text);
  font-variant-numeric: tabular-nums;
}
.ext-mods__level {
  width: 4.5rem;
}
.ext-mods__subtitle i {
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-mods__cols {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr));
  align-items: start;
  gap: var(--ext-space-3);
}
.ext-mods__cols > section {
  border-radius: var(--ext-radius);
  background: var(--ext-surface);
}
.ext-mods__list {
  display: grid;
}
.ext-mods__locked {
  margin-top: var(--ext-space-2);
}
</style>
