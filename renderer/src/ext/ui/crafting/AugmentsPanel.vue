<template>
  <div class="ext-theme ext-aug">
    <ExtBanner
      art="augments"
      :title="t('crafting.augments.name')"
      :intro="t('crafting.augments.intro')"
    />
    <GameDataStale />
    <GuideSearch
      v-if="total"
      v-model="query"
      guide="augments"
      :results="shown"
      class="ext-aug__search"
    />
    <SlotFilter
      v-if="total"
      v-model="slot"
      :groups="slotGroups"
      class="ext-aug__slots"
    />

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

    <table
      v-if="sections.length"
      class="ext-table ext-table--top ext-aug__table"
    >
      <colgroup>
        <col class="ext-aug__col-name" />
        <col v-for="g in groups" :key="g" />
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
          <th v-for="g in groups" :key="g">
            <span class="ext-aug__group">{{
              t(`crafting.augments.group.${g}`)
            }}</span>
            <span class="ext-aug__group-hint">{{
              slot ? slotName(slot) : t(`crafting.augments.group_hint.${g}`)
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
          <th :colspan="2 + groups.length">
            {{ section.title }}
            <span v-if="section.hint" class="ext-aug__muted">{{
              section.hint
            }}</span>
          </th>
        </tr>
        <tr v-for="row in section.rows" :key="row.id">
          <th scope="row">
            <div class="ext-aug__name">
              <img
                v-if="row.icon"
                :src="row.icon"
                alt=""
                class="ext-aug__icon"
                loading="lazy"
              />
              <span v-else class="ext-aug__icon" aria-hidden="true"></span>
              <span>
                {{ row.name }}
                <span v-if="row.tags" class="ext-aug__tags">{{
                  row.tags
                }}</span>
              </span>
            </div>
          </th>
          <td v-for="g in groups" :key="g">
            <span
              v-if="!row.cells[g].length"
              class="ext-aug__none"
              :title="t('crafting.augments.no_slot')"
              >—</span
            >
            <span
              v-for="(line, i) in row.cells[g]"
              :key="i"
              class="ext-aug__line"
            >
              <span v-if="line.where" class="ext-aug__where"
                >{{ line.where }}:</span
              >
              <span v-for="(l, j) in line.lines" :key="`l${j}`"
                >{{ l.text
                }}<span
                  v-if="!l.translated && translatable"
                  class="ext-aug__flag"
                  :title="t('crafting.augments.untranslated_hint')"
                >
                  {{ t("crafting.augments.untranslated") }}</span
                ><span v-if="j < line.lines.length - 1"> / </span></span
              >
              <span
                v-if="line.bonded.length"
                class="ext-aug__bonded"
                :title="t('crafting.augments.bonded_hint')"
              >
                {{ t("crafting.augments.bonded") }}
                <span v-for="(l, j) in line.bonded" :key="`b${j}`"
                  >{{ l.text
                  }}<span
                    v-if="!l.translated && translatable"
                    class="ext-aug__flag"
                    :title="t('crafting.augments.untranslated_hint')"
                  >
                    {{ t("crafting.augments.untranslated") }}</span
                  ><span v-if="j < line.bonded.length - 1"> / </span></span
                >
              </span>
            </span>
          </td>
          <td class="ext-table__num">
            <PriceCell :item="row.id" />
          </td>
        </tr>
      </tbody>
    </table>

    <p v-if="total" class="ext-aug__muted ext-aug__foot">
      {{ t("crafting.augments.price_note") }}
      {{ t("crafting.augments.source") }}
    </p>
  </div>
</template>

<script lang="ts">
import { AppConfig } from "@/web/Config";
import { computed, defineComponent, ref, toRef } from "vue";
import { guideQueries } from "./guide-query-store";
import { usePoeninja } from "@/web/background/Prices";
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
import GuideSearch from "./GuideSearch.vue";
import SlotFilter from "./SlotFilter.vue";
import {
  ExtBanner,
  ExtButton,
  ExtEmptyState,
  ExtSortHeader,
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
    GameDataStale,
    ExtBanner,
    ExtButton,
    ExtEmptyState,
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
            const raw = augmentCells(a);
            if (slot.value)
              for (const g of groups.value)
                raw[g] = augmentCellForSlot(raw[g], slot.value);
            if (slot.value && !groups.value.some((g) => raw[g].length))
              return [];
            const parts: string[] = [a.name, title];
            const cells = Object.fromEntries(
              AUGMENT_GROUP_IDS.map((g) => [
                g,
                raw[g].map((line) => {
                  const shown = {
                    where: where(g, line, raw[g]),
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

    return {
      t,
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
      // Em inglês não há o que marcar como "não traduzido".
      translatable: computed(() => AppConfig().language !== "en"),
    };
  },
});
</script>

<style scoped>
.ext-aug {
  padding: var(--ext-space-3);
  background: var(--ext-panel-surface);
}
.ext-aug__muted {
  margin: var(--ext-space-1) 0;
  color: var(--ext-muted);
  font-size: 0.8125rem;
  font-weight: normal;
  font-family: var(--ext-font-body);
}
.ext-aug__search {
  margin-top: var(--ext-space-2);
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
.ext-aug__name {
  display: flex;
  align-items: flex-start;
  gap: var(--ext-space-2);
}
.ext-aug__icon {
  width: 1.5rem;
  height: 1.5rem;
  object-fit: contain;
  flex: none;
}
.ext-aug__tags {
  display: block;
  color: var(--ext-muted);
  font-size: 0.75rem;
}
.ext-aug__line {
  display: block;
}
.ext-aug__line + .ext-aug__line {
  margin-top: var(--ext-space-1);
}
.ext-aug__where {
  margin-right: 0.25em;
  color: var(--ext-gold);
}
.ext-aug__none {
  color: var(--ext-muted);
}
.ext-aug__bonded {
  display: block;
  color: var(--ext-muted);
  cursor: help;
}
.ext-aug__flag {
  margin-left: var(--ext-space-1);
  color: var(--ext-verdict-caution);
  font-size: 0.75rem;
  cursor: help;
}
.ext-aug__foot {
  margin-top: var(--ext-space-3);
}
.ext-aug .ext-aug__slots {
  margin-top: var(--ext-space-2);
}
</style>
