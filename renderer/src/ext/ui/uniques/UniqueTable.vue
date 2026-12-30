<template>
  <table class="ext-table ext-ur__table">
    <thead>
      <tr>
        <th
          v-for="col in COLUMNS"
          :key="col.key"
          :class="{ 'ext-table__num': col.numeric }"
          :aria-sort="headerSort(col.key)"
        >
          <AppSortHeader
            :sort="sort"
            :k="col.key"
            :label="t(col.label)"
            @sort="emit('sort', col.key)"
          />
        </th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="row in rows" :key="row.name" v-bind="rowAttrs(row)">
        <td>
          <span
            :class="`ext-ur__tier ext-ur__tier--${row.tier}`"
            :title="t(`uniques.tier_hint.${row.tier}`)"
            >{{ row.tier }}</span
          >
        </td>
        <td>
          <span class="ext-cell-name">
            <img v-if="row.icon" :src="row.icon" alt="" loading="lazy" />
            <span>
              <span class="ext-ur__name">{{ row.label }}</span>
              <span class="ext-ur__base">
                <template v-if="row.label !== row.name"
                  >{{ row.name }}, </template
                >{{ row.base }}</span
              >
            </span>
            <AppBadge
              v-if="row.fit.worn"
              tone="good"
              :label="t('uniques.badge.worn')"
            />
            <AppBadge
              v-else-if="row.fit.guideFrom !== undefined"
              tone="gold"
              icon="star"
              :label="t('uniques.badge.guide')"
            />
            <AppBadge
              v-else-if="row.fit.fits"
              icon="person"
              :label="t('uniques.badge.fits', [row.fit.matches.length])"
            />
          </span>
        </td>
        <td :class="`ext-table__num ext-ur__trend--${row.trendSign}`">
          {{ row.trend }}
        </td>
        <td class="ext-table__num">
          <AppIcon
            name="warning"
            v-if="row.thin"
            class="ext-ur__thin"
            :title="t('uniques.thin')"
            :aria-label="t('uniques.thin')"
          />
          {{ row.listings }}
        </td>
        <td class="ext-table__num" @click.stop>
          <PriceCell :item="row.name" kind="unique" :divines="row.divine" />
        </td>
      </tr>
    </tbody>
  </table>
</template>

<script setup lang="ts">
import { useExtI18n } from "../i18n";
import PriceCell from "../trade/PriceCell.vue";
import type { SortState } from "../composables/sort";
import type { useCatalog } from "../composables/use-catalog";
import type { UniqueRow } from "./UniqueDetail.vue";
import { AppBadge, AppIcon, AppSortHeader } from "../components";

const COLUMNS = [
  { key: "tier", label: "uniques.col_tier", numeric: false },
  { key: "name", label: "uniques.col_item", numeric: false },
  { key: "trend", label: "uniques.col_trend", numeric: true },
  { key: "listings", label: "uniques.col_listings", numeric: true },
  { key: "price", label: "uniques.col_price", numeric: true },
] as const;
type Column = (typeof COLUMNS)[number]["key"];

defineProps<{
  rows: UniqueRow[];
  sort: SortState;
  /** Valor de `aria-sort` da coluna. */
  headerSort: (key: Column) => "ascending" | "descending" | undefined;
  rowAttrs: ReturnType<typeof useCatalog<UniqueRow>>["rowAttrs"];
}>();
const emit = defineEmits<{ sort: [key: Column] }>();

const { t } = useExtI18n();
</script>

<style scoped>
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
  border-color: var(--ext-edge);
  color: var(--ext-ink);
}
.ext-ur__tier--D {
  border-style: dashed;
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
</style>
