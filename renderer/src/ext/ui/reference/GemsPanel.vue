<template>
  <AppWidgetLayout class="ext-theme ext-gems">
    <template #header>
      <AppWindowBanner
        art="gems"
        :title="t('reference.gems.name')"
        :intro="t('reference.gems.intro')"
      />
      <GameDataStale />
    </template>

    <template v-if="all.length && !error" #toolbar>
      <GuideSearch v-model="query" guide="gems" :results="rows.length" />
      <div class="ext-filters">
        <AppTabs
          :model-value="skillFilter ? 'support' : state.kind"
          :tabs="kindTabs"
          :label="t('reference.gems.kind')"
          @update:model-value="state.kind = $event"
        />
        <AppTabs
          v-model="state.attribute"
          :tabs="attributeTabs"
          :label="t('reference.gems.attribute')"
        />
        <AppSwitch v-if="inUse.size" v-model="state.mine"
          ><span>{{ t("reference.gems.mine") }}</span></AppSwitch
        >
        <span class="ext-total">{{
          t("reference.gems.total", [rows.length])
        }}</span>
      </div>

      <p v-if="skillFilter" class="ext-gems__for">
        <span>{{
          t("reference.gems.supports_for", [skillFilter.label, rows.length])
        }}</span>
        <button
          type="button"
          class="ext-link"
          @click="state.supportsFor = null"
        >
          {{ t("reference.gems.clear_supports_for") }}
        </button>
      </p>
    </template>

    <p v-if="error" class="ext-gems__error">
      {{ t("reference.load_error", [error]) }}
    </p>
    <template v-else-if="all.length">
      <AppEmptyState
        v-if="!rows.length"
        scene="gems"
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
        <table class="ext-table ext-gems__table">
          <thead>
            <tr>
              <th :aria-sort="ariaSort('name')">
                <AppSortHeader
                  :sort="sort"
                  k="name"
                  :label="t('reference.gems.gem')"
                  @sort="sortBy"
                />
              </th>
              <th
                :aria-sort="ariaSort('tier')"
                :title="t('reference.gems.cut_hint')"
              >
                <AppSortHeader
                  :sort="sort"
                  k="tier"
                  :label="t('reference.gems.tier')"
                  @sort="sortBy"
                />
              </th>
              <th>{{ t("reference.gems.kind") }}</th>
              <th class="ext-table__num">
                {{ t("crafting.augments.col_price") }}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in shown" :key="row.gem.name" v-bind="rowAttrs(row)">
              <th scope="row">
                <span class="ext-cell-name">
                  <img
                    v-if="row.icon"
                    :src="row.icon"
                    alt=""
                    :data-generic="row.genericIcon || undefined"
                    :title="
                      row.genericIcon
                        ? t('reference.gems.generic_icon')
                        : undefined
                    "
                    loading="lazy"
                  />
                  <span>
                    <span
                      class="ext-gems__label"
                      :data-attr="row.attribute ?? undefined"
                      >{{ row.label }}</span
                    >
                    <small v-if="row.label !== row.gem.name">{{
                      row.gem.name
                    }}</small>
                  </span>
                </span>
              </th>
              <td>
                <template v-if="row.gem.tier">
                  {{ t("reference.gems.cut_level", [row.gem.tier]) }}
                  <small>{{ row.groups }}</small>
                </template>
                <small v-else-if="row.cutAs">{{
                  t("reference.gems.cut_as", [row.cutAs])
                }}</small>
                <template v-else>–</template>
              </td>
              <td>
                {{ row.kind }}
                <small v-if="row.tags">{{ row.tags }}</small>
              </td>
              <td class="ext-table__num">
                <PriceCell :item="row.gem.name" kind="gem" quiet />
              </td>
            </tr>
          </tbody>
        </table>
        <AppButton
          v-if="rows.length > limit"
          class="ext-gems__more"
          :label="t('uniques.show_more', [rows.length - limit])"
          @click="limit += PAGE"
        />
        <template v-if="current" #sheet>
          <AppDetailHeader
            :image="current.icon"
            :title="current.label"
            :note="
              current.label === current.gem.name ? undefined : current.gem.name
            "
          />
          <section class="ext-part">
            <AppKeyValueList :facts="facts" />
            <p>{{ current.description }}</p>
          </section>
          <section
            v-if="use.length"
            class="ext-part"
            :data-tone="inUse.has(current.gem.name) ? 'goal' : 'soft'"
          >
            <h4>{{ t("reference.gems.in_build") }}</h4>
            <p v-for="line in use" :key="line">{{ line }}</p>
          </section>
          <BuildHint what="gems" />
          <div class="ext-part ext-gems__acts">
            <BuyButton
              :item="current.gem.name"
              kind="gem"
              :label="t('uniques.buy')"
            />
            <AppButton
              v-if="!current.gem.support && !current.gem.cannotBeSupported"
              small
              :label="t('reference.gems.see_supports')"
              @click="state.supportsFor = current.gem.name"
            />
          </div>
        </template>
      </AppCatalogLayout>
    </template>
    <p v-else class="ext-gems__muted">{{ t("reference.loading") }}</p>
  </AppWidgetLayout>
</template>

<script lang="ts">
import { computed, defineComponent, ref, toRef, watch } from "vue";
import {
  filterGems,
  gemAttribute,
  gemToCut,
  sortGems,
  type Gem,
  type GemAttribute,
  type GemKind,
} from "../../core/reference/gems";
import { supportsFor } from "../../core/reference/gem-support";
import {
  matchesSearch,
  searchHaystack,
  searchTerms,
} from "../../core/crafting/guide-search";
import { loadGems } from "../../adapters/ext-data/load-crafting-data";
import {
  gemIcon,
  genericGemIcon,
  isKnownGem,
  localGemDescription,
  localGemName,
} from "../../adapters/ee2-data/gem-text";
import BuildHint from "../missing/BuildHint.vue";
import GameDataStale from "../game-data/GameDataStale.vue";
import { selectedBuild, selectedPlan } from "../build-checker/selected-build";
import { useExtI18n } from "../i18n";
import GuideSearch from "../crafting/GuideSearch.vue";
import { useItemClassName } from "../crafting/item-classes";
import { gemsState as state } from "./gems-store";
import { useGemTagName } from "./gem-tags";
import { useGemCut } from "./gem-cut";
import BuyButton from "../trade/BuyButton.vue";
import PriceCell from "../trade/PriceCell.vue";
import { gemUse } from "./gem-use";
import { useCatalog } from "../composables/use-catalog";
import {
  AppTabs,
  AppWindowBanner,
  AppButton,
  AppCatalogLayout,
  AppEmptyState,
  AppKeyValueList,
  AppDetailHeader,
  AppSortHeader,
  AppSwitch,
  AppWidgetLayout,
} from "../components";
import { useSort } from "../composables/sort";

const PAGE = 120;
const KINDS: (GemKind | null)[] = [null, "skill", "support"];
const ATTRIBUTES: (GemAttribute | null)[] = [null, "str", "dex", "int"];
const ATTRIBUTE_COLOR: Record<GemAttribute, string> = {
  str: "var(--ext-attr-str)",
  dex: "var(--ext-attr-dex)",
  int: "var(--ext-attr-int)",
};

/** Guia de gemas: habilidades e suportes, com tags, tier, atributo e descrição. */
export default defineComponent({
  name: "ExtGemsPanel",
  components: {
    BuildHint,
    AppWidgetLayout,
    GameDataStale,
    AppTabs,
    BuyButton,
    PriceCell,
    AppWindowBanner,
    AppButton,
    AppCatalogLayout,
    AppEmptyState,
    AppKeyValueList,
    AppDetailHeader,
    AppSortHeader,
    AppSwitch,
    GuideSearch,
  },
  setup() {
    const { t } = useExtI18n();
    const all = ref<Gem[]>([]);
    const error = ref<string | null>(null);
    const query = toRef(state, "query");
    const limit = ref(PAGE);
    const className = useItemClassName();

    loadGems()
      .then((r) =>
        r.match(
          // Só gemas de verdade: o PoB lista junto habilidades de ascendência.
          (list) => (all.value = list.filter((g) => isKnownGem(g.name))),
          (e) => (error.value = e),
        ),
      )
      .catch((e: unknown) => (error.value = String(e)));

    const tagName = useGemTagName();
    const { groups } = useGemCut();

    const views = computed(() =>
      sortGems(all.value, (g) => localGemName(g.name)).map((gem) => {
        const label = localGemName(gem.name);
        const tags = gem.tags.map(tagName);
        const weapons = gem.weapons.map(className);
        const cut = gemToCut(gem.name);
        return {
          gem,
          label,
          description: localGemDescription(gem.name) ?? gem.description,
          groups: groups(gem),
          cutAs: cut === gem.name ? "" : localGemName(cut),
          icon: gemIcon(gem.name) ?? genericGemIcon(gem.support),
          genericIcon: !gemIcon(gem.name),
          attribute: gemAttribute(gem),
          kind: t(`reference.gems.kinds.${gem.support ? "support" : "skill"}`),
          tags: tags.join(", "),
          weapons: weapons.join(", "),
          haystack: searchHaystack([
            label,
            gem.name,
            ...gem.tags,
            ...tags,
            ...weapons,
            gem.description ?? "",
            localGemDescription(gem.name) ?? "",
            groups(gem),
            // Quem procura "Vincular Espectro" também quer ver o Espectro.
            cut,
            localGemName(cut),
          ]),
        };
      }),
    );

    /** Habilidade escolhida em "suportes que servem" (do price check ou do build checker). */
    const skillFilter = computed(() => {
      const gem = state.supportsFor
        ? all.value.find((g) => g.name === state.supportsFor && !g.support)
        : undefined;
      return gem
        ? {
            gem,
            label: localGemName(gem.name),
            supports: supportsFor(gem, all.value),
          }
        : undefined;
    });

    /** Onde a build e o guia usam cada gema, pelo nome em inglês. */
    const inUse = computed(() =>
      gemUse(selectedBuild.value?.character, selectedPlan.value),
    );
    const terms = computed(() => searchTerms(query.value));
    const rows = computed(() => {
      const filter = skillFilter.value;
      const allowed = new Set(
        filterGems(filter ? filter.supports : all.value, {
          kind: filter ? null : state.kind,
          attribute: state.attribute,
        }),
      );
      return views.value.filter(
        (v) =>
          allowed.has(v.gem) &&
          (!state.mine || !inUse.value.size || inUse.value.has(v.gem.name)) &&
          matchesSearch(v.haystack, terms.value),
      );
    });
    watch(
      [
        query,
        () => state.kind,
        () => state.attribute,
        () => state.supportsFor,
        () => state.mine,
      ],
      () => (limit.value = PAGE),
    );
    const { sort, sorted, sortBy, ariaSort } = useSort(
      rows,
      {
        name: { value: (v) => v.label },
        tier: { value: (v) => v.gem.tier || undefined, first: "desc" },
      },
      { key: "", direction: "asc" },
    );
    const shown = computed(() => sorted.value.slice(0, limit.value));

    const { current, open, rowAttrs } = useCatalog(shown, (v) => v.gem.name);
    const facts = computed(() => {
      const row = current.value;
      if (!row) return [];
      const label = (key: string) => t(`reference.gems.${key}`);
      return [
        {
          label: label("tier"),
          value: row.gem.tier
            ? [t("reference.gems.cut_level", [row.gem.tier]), row.groups]
                .filter(Boolean)
                .join(", ")
            : row.cutAs && t("reference.gems.cut_as", [row.cutAs]),
        },
        { label: label("kind"), value: row.kind },
        { label: label("tag_list"), value: row.tags },
        { label: label("needs"), value: row.weapons },
      ];
    });
    /** Sem build nem guia não há o que dizer. */
    const use = computed(() => {
      const row = current.value;
      if (!row || !inUse.value.size) return [];
      const found = inUse.value.get(row.gem.name);
      if (!found) return [t("reference.gems.use.none")];
      return found.map(({ from, skill, level }) =>
        skill
          ? t(`reference.gems.use.${from}_support`, [localGemName(skill)])
          : t(`reference.gems.use.${from}_skill`, [level]),
      );
    });

    const kindTabs = computed(() =>
      KINDS.map((value) => ({
        value,
        label: t(`reference.gems.kinds.${value ?? "all"}`),
        disabled: Boolean(skillFilter.value) && value !== "support",
      })),
    );
    const attributeTabs = computed(() =>
      ATTRIBUTES.map((value) => ({
        value,
        label: t(`reference.gems.attributes.${value ?? "all"}`),
        dot: value ? ATTRIBUTE_COLOR[value] : undefined,
      })),
    );

    return {
      t,
      PAGE,
      kindTabs,
      attributeTabs,
      all,
      error,
      state,
      query,
      limit,
      rows,
      sort,
      sortBy,
      ariaSort,
      shown,
      skillFilter,
      inUse,
      current,
      open,
      rowAttrs,
      facts,
      use,
    };
  },
});
</script>

<style scoped>
.ext-gems {
  padding: var(--ext-window-pad);
  background: var(--ext-panel-surface);
  font-size: 0.875rem;
}
.ext-gems__muted {
  margin: 0;
  color: var(--ext-muted);
}
.ext-gems__error {
  color: var(--ext-verdict-skip);
}
.ext-gems__for {
  display: flex;
  align-items: baseline;
  gap: var(--ext-space-2);
  margin: 0;
  color: var(--ext-gold);
}
.ext-gems__table small {
  display: block;
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
/* Sem ícone próprio: a gema bruta, apagada para não passar pelo ícone da gema. */
.ext-gems img[data-generic] {
  opacity: 0.55;
  filter: grayscale(0.4);
}
.ext-gems__more {
  justify-self: center;
}
.ext-gems__acts {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ext-space-2);
}
.ext-gems__label[data-attr="str"] {
  color: var(--ext-attr-str);
}
.ext-gems__label[data-attr="dex"] {
  color: var(--ext-attr-dex);
}
.ext-gems__label[data-attr="int"] {
  color: var(--ext-attr-int);
}
</style>
