<template>
  <ExtWidgetLayout class="ext-theme ext-omen">
    <template #header>
      <ExtBanner
        art="omens"
        :title="t('crafting.omens.name')"
        :intro="t('crafting.omens.intro')"
      />
      <GameDataStale />
    </template>
    <template v-if="total" #toolbar>
      <GuideSearch v-model="query" guide="omens" :results="shown" />
    </template>

    <p v-if="error" class="ext-omen__error">
      {{ t("crafting.omens.load_error", [error]) }}
    </p>
    <p v-else-if="slow" class="ext-omen__muted">
      {{ t("crafting.omens.loading") }}
    </p>

    <ExtEmptyState
      v-if="total && !shown"
      scene="craft"
      :headline="t('empty_state.search_headline')"
      :title="t('guides.no_results', [query.trim()])"
      :description="t('empty_state.search_description')"
    >
      <ExtButton
        small
        variant="ghost"
        icon="close"
        :label="t('empty_state.clear_search')"
        @click="query = ''"
      />
    </ExtEmptyState>

    <table v-if="sections.length" class="ext-table ext-omen__table">
      <colgroup>
        <col class="ext-omen__col-name" />
        <col />
        <col class="ext-omen__col-price" />
      </colgroup>
      <thead>
        <tr>
          <th :aria-sort="ariaSort('name')">
            <ExtSortHeader
              :sort="sort"
              k="name"
              :label="t('crafting.omens.col_omen')"
              @sort="sortBy"
            />
          </th>
          <th>{{ t("crafting.omens.col_effect") }}</th>
          <th class="ext-table__num" :aria-sort="ariaSort('price')">
            <ExtSortHeader
              :sort="sort"
              k="price"
              :label="t('crafting.omens.col_price')"
              @sort="sortBy"
            />
          </th>
        </tr>
      </thead>
      <tbody v-for="section in ordered" :key="section.id">
        <tr v-if="section.title" class="ext-table__group">
          <th colspan="3">
            <div class="ext-omen__name">
              <img
                v-if="section.icon"
                :src="section.icon"
                alt=""
                class="ext-omen__icon"
                loading="lazy"
              />
              <span>{{ section.title }}</span>
            </div>
          </th>
        </tr>
        <tr v-for="row in section.rows" :key="row.id">
          <th scope="row">
            <div class="ext-omen__name">
              <img
                v-if="row.icon"
                :src="row.icon"
                alt=""
                class="ext-omen__icon"
                loading="lazy"
              />
              <span v-else class="ext-omen__icon" aria-hidden="true"></span>
              <span>{{ row.name }}</span>
            </div>
          </th>
          <td>
            <span v-if="row.effect"
              ><span
                v-for="(part, i) in row.parts"
                :key="i"
                :class="{ 'ext-omen__key': part.key }"
                >{{ part.text }}</span
              ></span
            >
            <span v-else class="ext-omen__muted">{{
              t("crafting.omens.no_text")
            }}</span>
            <span
              v-if="row.untranslated"
              class="ext-omen__flag"
              :title="t('crafting.omens.untranslated_hint')"
              >{{ t("crafting.omens.untranslated") }}</span
            >
          </td>
          <td class="ext-table__num">
            <PriceCell :item="row.ref" />
          </td>
        </tr>
      </tbody>
    </table>

    <p v-if="sections.length" class="ext-omen__muted ext-omen__foot">
      {{ t("crafting.omens.price_note") }} {{ t("crafting.omens.source") }}
    </p>
  </ExtWidgetLayout>
</template>

<script lang="ts">
import { computed, defineComponent, ref, toRef } from "vue";
import { guideQueries } from "./guide-query-store";
import {
  matchesSearch,
  searchHaystack,
  searchTerms,
} from "../../core/crafting/guide-search";
import { usePoeninja } from "@/web/background/Prices";
import {
  omenEffect,
  omenEffectParts,
  omenSections,
  type Omen,
  type OmenTranslations,
} from "../../core/crafting/omens";
import {
  loadOmenTranslations,
  loadOmens,
} from "../../adapters/ext-data/load-crafting-data";
import { itemIcon, localItemName } from "../../adapters/ee2-data/crafting-text";
import { useSlowFlag } from "../composables/use-slow-flag";
import { gameLocale } from "../game-names";
import { useExtI18n } from "../i18n";
import GameDataStale from "../game-data/GameDataStale.vue";
import PriceCell from "../trade/PriceCell.vue";
import GuideSearch from "./GuideSearch.vue";
import {
  ExtBanner,
  ExtButton,
  ExtEmptyState,
  ExtSortHeader,
  ExtWidgetLayout,
} from "../components";
import { useSort } from "../composables/sort";

/** Os dados dos presságios são fixos: carregam uma vez para todas as janelas. */
const omens = ref<Omen[]>([]);
const translations = ref<OmenTranslations>({});
const error = ref<string | null>(null);
const pending = ref(true);
let started = false;

function ensureLoaded() {
  if (started) return;
  started = true;
  Promise.all([loadOmens(), loadOmenTranslations()])
    .then(([list, pt]) => {
      list.match(
        (value) => (omens.value = value),
        (e) => (error.value = e),
      );
      // Sem tradução o guia segue em inglês.
      pt.map((value) => (translations.value = value));
    })
    .catch((e: unknown) => (error.value = String(e)))
    .finally(() => (pending.value = false));
}

/**
 * Guia de presságios numa tabela só, agrupado pela moeda ou mecânica que cada
 * um muda, com o preço do poe.ninja que o EE2 já carrega.
 */
export default defineComponent({
  name: "ExtOmensPanel",
  components: {
    ExtWidgetLayout,
    GameDataStale,
    ExtBanner,
    ExtButton,
    ExtEmptyState,
    ExtSortHeader,
    GuideSearch,
    PriceCell,
  },
  setup() {
    const { t } = useExtI18n();
    const slow = useSlowFlag(pending);
    const ninja = usePoeninja();
    ensureLoaded();
    // Mesmo pedido de preços que o price check faz (com o cache do EE2).
    ninja.queuePricesFetch();

    function divines(name: string): number | undefined {
      // Ler a taxa refaz a tabela quando os preços chegam.
      if (!ninja.xchgRate.value) return undefined;
      return ninja.findPriceByQuery({ ns: "ITEM", name })?.primaryValue;
    }

    const allSections = computed(() => {
      return omenSections(omens.value).map(({ group, omens: list }) => {
        const title = group.currency
          ? localItemName(group.currency)
          : t(`crafting.omens.group.${group.id}`);
        return {
          id: group.id,
          title,
          icon: group.currency ? itemIcon(group.currency) : undefined,
          rows: list.map((omen) => {
            const effect = omenEffect(omen, translations.value, gameLocale());
            const name = localItemName(omen.name);
            return {
              id: omen.id,
              ref: omen.name,
              name,
              icon: itemIcon(omen.name),
              effect: effect.text,
              parts: omenEffectParts(effect.text),
              untranslated: Boolean(effect.text) && !effect.translated,
              value: divines(omen.name),
              // Busca também pelo nome e texto em inglês, que aparecem em guias.
              haystack: searchHaystack([
                name,
                omen.name,
                effect.text,
                omen.text,
                title,
              ]),
            };
          }),
        };
      });
    });

    const query = toRef(guideQueries, "omens");
    const total = computed(() =>
      allSections.value.reduce((n, s) => n + s.rows.length, 0),
    );
    const sections = computed(() => {
      const terms = searchTerms(query.value);
      return allSections.value
        .map((s) => ({
          ...s,
          rows: s.rows.filter((r) => matchesSearch(r.haystack, terms)),
        }))
        .filter((s) => s.rows.length);
    });
    const { sort, sorted, sortBy, ariaSort } = useSort(
      computed(() => sections.value.flatMap((s) => s.rows)),
      {
        name: { value: (row) => row.name },
        price: { value: (row) => row.value, first: "desc" },
      },
      { key: "", direction: "asc" },
    );
    /** Ordenada, a tabela junta tudo numa lista só; sem ordem escolhida, volta aos grupos. */
    const ordered = computed(() =>
      sort.key
        ? [
            {
              ...sections.value[0],
              id: "all" as never,
              title: "",
              rows: sorted.value,
            },
          ]
        : sections.value,
    );
    const shown = computed(() =>
      sections.value.reduce((n, s) => n + s.rows.length, 0),
    );

    return {
      t,
      sort,
      sortBy,
      ariaSort,
      ordered,
      error,
      slow,
      sections,
      query,
      total,
      shown,
    };
  },
});
</script>

<style scoped>
.ext-omen {
  padding: var(--ext-space-3);
  background: var(--ext-panel-surface);
}
.ext-omen__muted {
  margin: var(--ext-space-1) 0;
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-omen__error {
  color: var(--ext-verdict-skip);
  font-size: 0.875rem;
}
.ext-omen__table {
  table-layout: fixed;
  font-size: 0.875rem;
}
.ext-omen__col-name {
  width: 17rem;
}
.ext-omen__col-price {
  width: 9rem;
}
.ext-omen__name {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
}
.ext-omen__icon {
  width: 1.5rem;
  height: 1.5rem;
  object-fit: contain;
  flex: none;
}
.ext-omen__key {
  color: var(--ext-gold);
}
.ext-omen__flag {
  margin-left: var(--ext-space-2);
  color: var(--ext-verdict-caution);
  font-size: 0.75rem;
  cursor: help;
}
.ext-omen__foot {
  margin-top: var(--ext-space-3);
}
</style>
