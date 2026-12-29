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
      <div class="ext-filters">
        <ExtTabs
          v-model="aim"
          :tabs="aimTabs"
          :label="t('crafting.omens.aim.label')"
        />
        <span class="ext-total">{{ t("crafting.omens.total", [shown]) }}</span>
      </div>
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

    <ExtCatalog v-if="sections.length" v-model:open="open">
      <table class="ext-table ext-omen__table">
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
              <div class="ext-cell-name">
                <img
                  v-if="section.icon"
                  :src="section.icon"
                  alt=""
                  loading="lazy"
                />
                <span>{{ section.title }}</span>
              </div>
            </th>
          </tr>
          <tr v-for="row in section.rows" :key="row.id" v-bind="rowAttrs(row)">
            <th scope="row">
              <div class="ext-cell-name">
                <img v-if="row.icon" :src="row.icon" alt="" loading="lazy" />
                <span>{{ row.name }}</span>
              </div>
            </th>
            <td>
              <OmenEffect :omen="row" />
            </td>
            <td class="ext-table__num">
              <PriceCell :item="row.ref" />
            </td>
          </tr>
        </tbody>
      </table>
      <template v-if="current" #sheet>
        <ExtSheetHead
          :image="current.icon"
          :title="current.name"
          :note="current.name === current.ref ? undefined : current.ref"
        >
          <template #actions>
            <PriceCell :item="current.ref" />
          </template>
        </ExtSheetHead>
        <section class="ext-part">
          <p><OmenEffect :omen="current" /></p>
        </section>
        <section v-if="current.aim" class="ext-part" data-tone="goal">
          <h4>{{ t("crafting.omens.when") }}</h4>
          <p>{{ t(`crafting.omens.when_text.${current.aim}`) }}</p>
        </section>
        <section class="ext-part">
          <h4>{{ t("crafting.omens.how") }}</h4>
          <StepList :steps="howTo" />
        </section>
      </template>
    </ExtCatalog>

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
  OMEN_AIMS,
  omenAim,
  omenEffect,
  omenEffectParts,
  omenSections,
  type Omen,
  type OmenAim,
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
import StepList from "../endgame/StepList.vue";
import OmenEffect from "./OmenEffect.vue";
import { useCatalog } from "../composables/use-catalog";
import GuideSearch from "./GuideSearch.vue";
import {
  ExtBanner,
  ExtButton,
  ExtCatalog,
  ExtEmptyState,
  ExtSheetHead,
  ExtSortHeader,
  ExtTabs,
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
    ExtCatalog,
    ExtEmptyState,
    ExtSheetHead,
    ExtSortHeader,
    ExtTabs,
    GuideSearch,
    OmenEffect,
    PriceCell,
    StepList,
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
              aim: omenAim(omen),
              currency: group.currency ? title : "",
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

    /** O que se quer mexer: só um lado da peça, ou tirar em vez de pôr. */
    const aim = ref<OmenAim | "">("");
    const aimTabs = computed(() =>
      (["", ...OMEN_AIMS] as const).map((value) => ({
        value,
        label: t(`crafting.omens.aim.${value || "all"}`),
      })),
    );
    const query = toRef(guideQueries, "omens");
    const total = computed(() =>
      allSections.value.reduce((n, s) => n + s.rows.length, 0),
    );
    const sections = computed(() => {
      const terms = searchTerms(query.value);
      return allSections.value
        .map((s) => ({
          ...s,
          rows: s.rows.filter(
            (r) =>
              (!aim.value || r.aim?.includes(aim.value)) &&
              matchesSearch(r.haystack, terms),
          ),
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

    const { current, open, rowAttrs } = useCatalog(
      computed(() => ordered.value.flatMap((s) => s.rows)),
      (row) => row.id,
    );
    const howTo = computed(() =>
      [
        t("crafting.omens.steps.activate"),
        current.value?.currency
          ? t("crafting.omens.steps.orb", [current.value.currency])
          : t("crafting.omens.steps.keep"),
        t("crafting.omens.steps.spent"),
      ].map((text) => ({ en: text, pt: text })),
    );

    return {
      t,
      aim,
      aimTabs,
      current,
      open,
      rowAttrs,
      howTo,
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
  padding: var(--ext-window-pad);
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
.ext-omen__foot {
  margin-top: var(--ext-space-3);
}
</style>
