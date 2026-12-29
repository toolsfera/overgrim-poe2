<template>
  <ExtWidgetLayout class="ext-theme ext-aug">
    <template #header>
      <ExtBanner
        art="augments"
        :title="t('crafting.augments.name')"
        :intro="t('crafting.augments.intro')"
      />
      <GameDataStale />
    </template>
    <template v-if="total" #toolbar>
      <GuideSearch v-model="query" guide="augments" :results="shown" />
      <SlotFilter v-model="slot" :groups="slotGroups" />
      <p class="ext-filters">
        <span class="ext-total">{{
          t("crafting.augments.total", [shown])
        }}</span>
      </p>
    </template>

    <p v-if="error" class="ext-aug__error">
      {{ t("crafting.augments.load_error", [error]) }}
    </p>
    <p v-else-if="slow" class="ext-aug__muted">
      {{ t("crafting.augments.loading") }}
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
      <table
        class="ext-table ext-table--stack ext-aug__table"
        :class="{ 'ext-table--top': !slot }"
      >
        <colgroup>
          <col class="ext-aug__col-name" />
          <col v-for="g in groups" :key="g" />
          <col v-if="slot" />
          <col class="ext-aug__col-price" />
        </colgroup>
        <thead>
          <tr>
            <th :aria-sort="ariaSort('name')">
              <ExtSortHeader
                :sort="sort"
                k="name"
                :label="t('crafting.augments.col_name')"
                @sort="sortBy"
              />
            </th>
            <template v-if="slot">
              <th>{{ slotName(slot) }}</th>
              <th :title="t('crafting.augments.bonded_hint')">
                {{ t("crafting.augments.bonded_col") }}
              </th>
            </template>
            <th v-for="g in slot ? [] : groups" :key="g">
              <span class="ext-aug__group">{{
                t(`crafting.augments.group.${g}`)
              }}</span>
              <span class="ext-aug__group-hint">{{
                t(`crafting.augments.group_hint.${g}`)
              }}</span>
            </th>
            <th class="ext-table__num" :aria-sort="ariaSort('price')">
              <ExtSortHeader
                :sort="sort"
                k="price"
                :label="t('crafting.augments.col_price')"
                @sort="sortBy"
              />
            </th>
          </tr>
        </thead>
        <tbody v-for="section in ordered" :key="section.id">
          <tr v-if="section.title" class="ext-table__group">
            <th :colspan="slot ? 4 : 2 + groups.length">
              {{ section.title }}
              <span v-if="section.hint" class="ext-aug__muted">{{
                section.hint
              }}</span>
            </th>
          </tr>
          <tr
            v-for="row in section.rows"
            :key="row.id"
            v-bind="slot ? rowAttrs(row) : {}"
          >
            <th scope="row">
              <div class="ext-cell-name">
                <img v-if="row.icon" :src="row.icon" alt="" loading="lazy" />
                <span>
                  {{ row.name }}
                  <small v-if="row.tags">{{ row.tags }}</small>
                </span>
              </div>
            </th>
            <template v-if="slot">
              <td :data-label="slotName(slot)">
                <AugmentLines :lines="row.cells[groups[0]]" only="lines" />
              </td>
              <td
                class="ext-aug__muted"
                :data-label="t('crafting.augments.bonded_col')"
              >
                <AugmentLines :lines="row.cells[groups[0]]" only="bonded" />
              </td>
            </template>
            <template v-else>
              <td
                v-for="g in groups"
                :key="g"
                :data-label="t(`crafting.augments.group.${g}`)"
              >
                <AugmentLines :lines="row.cells[g]" />
              </td>
            </template>
            <td class="ext-table__num">
              <PriceCell :item="row.id" />
            </td>
          </tr>
        </tbody>
      </table>
      <template v-if="slot && current" #sheet>
        <ExtSheetHead
          :image="current.icon"
          :title="current.name"
          :note="current.tags || undefined"
        >
          <template #actions><PriceCell :item="current.id" /></template>
        </ExtSheetHead>
        <section class="ext-part" data-tone="goal">
          <h4>{{ slotName(slot) }}</h4>
          <AugmentLines :lines="current.cells[groups[0]]" />
        </section>
        <section v-if="elsewhere.length" class="ext-part">
          <h4>{{ t("crafting.augments.others_title") }}</h4>
          <div v-for="g in elsewhere" :key="g" class="ext-aug__other">
            <strong>{{ t(`crafting.augments.group.${g}`) }}</strong>
            <AugmentLines :lines="current.all[g]" />
          </div>
        </section>
      </template>
    </ExtCatalog>

    <p v-if="total" class="ext-aug__muted ext-aug__foot">
      {{ t("crafting.augments.price_note") }}
      {{ t("crafting.augments.source") }}
    </p>
  </ExtWidgetLayout>
</template>

<script lang="ts">
import { computed, defineComponent, ref, toRef } from "vue";
import { guideQueries } from "./guide-query-store";
import { usePoeninja } from "../../adapters/ee2/prices";
import {
  AUGMENT_GROUP_IDS,
  AUGMENT_GROUP_SLOTS,
  SHIELD_SLOTS,
  augmentCellForSlot,
  augmentCells,
  augmentSections,
  genericSlots,
  runeTier,
  type Augment,
  type AugmentCellLine,
  type AugmentGroupId,
  type AugmentSectionId,
} from "../../core/crafting/augments";
import {
  matchesSearch,
  searchHaystack,
  searchTerms,
} from "../../core/crafting/guide-search";
import { loadAugments } from "../../adapters/ext-data/load-crafting-data";
import {
  itemIcon,
  localItemName,
  translateStatLines,
} from "../../adapters/ee2-data/crafting-text";
import { useSlowFlag } from "../composables/use-slow-flag";
import { useExtI18n } from "../i18n";
import GameDataStale from "../game-data/GameDataStale.vue";
import PriceCell from "../trade/PriceCell.vue";
import AugmentLines from "./AugmentLines.vue";
import { useCatalog } from "../composables/use-catalog";
import GuideSearch from "./GuideSearch.vue";
import SlotFilter from "./SlotFilter.vue";
import {
  ExtBanner,
  ExtButton,
  ExtCatalog,
  ExtEmptyState,
  ExtSheetHead,
  ExtSortHeader,
  ExtWidgetLayout,
} from "../components";
import { useSort } from "../composables/sort";

/** Seções com uma linha de explicação ao lado do título. */
const SECTION_HINTS = new Set<AugmentSectionId>([
  "runeSpecial",
  "idol",
  "ancient",
  "bound",
  "legacy",
]);

/** Os dados são fixos: carregam uma vez para todas as janelas. */
const augments = ref<Augment[]>([]);
const error = ref<string | null>(null);
const pending = ref(true);
let started = false;

function ensureLoaded() {
  if (started) return;
  started = true;
  loadAugments()
    .then((result) =>
      result.match(
        (value) => (augments.value = value),
        (e) => (error.value = e),
      ),
    )
    .catch((e: unknown) => (error.value = String(e)))
    .finally(() => (pending.value = false));
}

/**
 * Guia de runas, núcleos de alma e ídolos numa tabela só: cada linha é um
 * item, cada coluna um grupo de peças. Textos no idioma do jogo, pelos dados
 * do EE2; o que faltar lá fica em inglês, marcado.
 */
export default defineComponent({
  name: "ExtAugmentsPanel",
  components: {
    ExtWidgetLayout,
    GameDataStale,
    AugmentLines,
    ExtBanner,
    ExtButton,
    ExtCatalog,
    ExtEmptyState,
    ExtSheetHead,
    ExtSortHeader,
    GuideSearch,
    PriceCell,
    SlotFilter,
  },
  setup() {
    const { t, locale } = useExtI18n();
    const slow = useSlowFlag(pending);
    const ninja = usePoeninja();
    ensureLoaded();
    ninja.queuePricesFetch();

    function divines(name: string): number | undefined {
      // Ler a taxa refaz a tabela quando os preços chegam.
      if (!ninja.xchgRate.value) return undefined;
      return ninja.findPriceByQuery({ ns: "ITEM", name })?.primaryValue;
    }

    const slotName = (slot: string) =>
      t(`crafting.augments.slot.${slot.replace(/ /g, "_")}`);

    /** A peça escolhida: sobra a coluna do grupo dela e só o que encaixa nela. */
    const slot = ref("");
    const groups = computed(() =>
      AUGMENT_GROUP_IDS.filter(
        (g) => !slot.value || AUGMENT_GROUP_SLOTS[g].includes(slot.value),
      ),
    );
    const slotGroups = computed(() =>
      AUGMENT_GROUP_IDS.map((g) => ({
        label: t(`crafting.augments.group.${g}`),
        slots: AUGMENT_GROUP_SLOTS[g].map((id) => ({
          id,
          label: slotName(id),
        })),
      })),
    );

    /** "Tarja, Broquel" ou "Escudos" quando são os quatro. */
    function slotLabel(slots: string[]) {
      const shields = SHIELD_SLOTS.every((s) => slots.includes(s));
      const rest = shields
        ? slots.filter((s) => !SHIELD_SLOTS.includes(s))
        : slots;
      return [
        ...(shields ? [t("crafting.augments.shields")] : []),
        ...rest.map(slotName),
      ].join(", ");
    }

    /**
     * Rótulo da linha. A genérica só leva rótulo se a célula tem outras linhas:
     * as peças que sobram ("Cetro") ou "Demais" nas armas de ataque.
     */
    function where(
      group: AugmentGroupId,
      line: AugmentCellLine,
      cell: AugmentCellLine[],
    ) {
      if (line.slots.length) return slotLabel(line.slots);
      if (cell.length === 1) return "";
      const rest = genericSlots(group, cell);
      return rest ? slotLabel(rest) : t("crafting.augments.others");
    }

    /** Runas comuns pela família no idioma do jogo, depois pela versão. */
    function sortRunes(list: Augment[]) {
      const key = (a: Augment) => {
        const { family, tier } = runeTier(a.name);
        return { family: localItemName(family), tier };
      };
      return list
        .map((a) => ({ a, k: key(a) }))
        .sort(
          (x, y) =>
            x.k.family.localeCompare(y.k.family, locale.value) ||
            x.k.tier - y.k.tier,
        )
        .map((x) => x.a);
    }

    const allSections = computed(() => {
      return augmentSections(augments.value).map(({ id, augments: found }) => {
        const list = id === "rune" ? sortRunes(found) : found;
        const title = t(`crafting.augments.section.${id}`);
        return {
          id,
          title,
          hint: SECTION_HINTS.has(id)
            ? t(`crafting.augments.section_hint.${id}`)
            : "",
          rows: list.flatMap((a) => {
            const full = augmentCells(a);
            const raw = { ...full };
            if (slot.value)
              for (const g of groups.value)
                raw[g] = augmentCellForSlot(raw[g], slot.value);
            if (slot.value && !groups.value.some((g) => raw[g].length))
              return [];
            const parts: string[] = [a.name, title];
            const view = (from: typeof full) =>
              Object.fromEntries(
                AUGMENT_GROUP_IDS.map((g) => [
                  g,
                  from[g].map((line) => {
                    const shown = {
                      where: where(g, line, from[g]),
                      lines: translateStatLines(line.lines),
                      bonded: translateStatLines(line.bonded),
                    };
                    parts.push(
                      shown.where,
                      ...shown.lines.map((l) => l.text),
                      ...shown.bonded.map((l) => l.text),
                      ...line.lines,
                    );
                    return shown;
                  }),
                ]),
              );
            const cells = view(raw);
            const name = localItemName(a.name);
            const tags = [
              a.level > 0 ? t("crafting.augments.level", [a.level]) : "",
              a.limit === 1 && id === "soulCore"
                ? t("crafting.augments.one_per_item")
                : "",
            ]
              .filter(Boolean)
              .join(", ");
            const row = {
              id: a.name,
              name,
              tags,
              icon: itemIcon(a.name),
              cells,
              // Sem peça escolhida é a mesma coisa: não refaz a conta.
              all: slot.value ? view(full) : cells,
              value: divines(a.name),
              haystack: searchHaystack([name, ...parts]),
            };
            return [row];
          }),
        };
      });
    });

    const query = toRef(guideQueries, "augments");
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

    const { current, open, rowAttrs } = useCatalog(
      computed(() => ordered.value.flatMap((s) => s.rows)),
      (row) => row.id,
    );
    /** Os outros grupos de peças em que o item escolhido também entra. */
    const elsewhere = computed(() =>
      AUGMENT_GROUP_IDS.filter(
        (g) => !groups.value.includes(g) && current.value?.all[g].length,
      ),
    );

    return {
      t,
      current,
      open,
      rowAttrs,
      elsewhere,
      sort,
      sortBy,
      ariaSort,
      ordered,
      slot,
      slotName,
      slotGroups,
      groups,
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
.ext-aug {
  padding: var(--ext-window-pad);
  background: var(--ext-panel-surface);
}
.ext-aug__muted {
  margin: var(--ext-space-1) 0;
  color: var(--ext-muted);
  font-size: 0.8125rem;
  font-weight: normal;
  font-family: var(--ext-font-body);
}
.ext-aug__error {
  color: var(--ext-verdict-skip);
  font-size: 0.875rem;
}
.ext-aug__table {
  table-layout: fixed;
  font-size: 0.8125rem;
}
.ext-aug__col-name {
  width: 14rem;
}
.ext-aug__col-price {
  width: 8.5rem;
}
.ext-aug__group {
  display: block;
  color: var(--ext-gold);
  font-family: var(--ext-font-display);
}
.ext-aug__group-hint {
  display: block;
  font-size: 0.75rem;
}
.ext-aug__other strong {
  display: block;
  color: var(--ext-gold);
  font-weight: normal;
}
.ext-aug__foot {
  margin-top: var(--ext-space-3);
}
.ext-aug .ext-aug__slots {
  margin-top: var(--ext-space-2);
}
</style>
