<template>
  <AppCatalogLayout
    :open="sheetOpen"
    @update:open="emit('update:sheetOpen', $event)"
  >
    <table class="ext-table ext-look__table">
      <thead>
        <tr>
          <th>{{ t("lookup.col_name") }}</th>
          <th data-extra>{{ t("lookup.col_kind") }}</th>
          <th data-extra>{{ t("lookup.col_match") }}</th>
          <th class="ext-table__num">{{ t("uniques.col_price") }}</th>
        </tr>
      </thead>
      <tbody id="ext-look-results" role="listbox">
        <tr
          v-for="(row, index) in results"
          :id="`ext-look-${index}`"
          :key="`${row.kind}:${row.id}`"
          role="option"
          class="ext-table__pick"
          :aria-selected="index === active"
          :data-on="index === active || undefined"
          @click="emit('choose', index)"
          @dblclick="emit('open', row)"
        >
          <th scope="row">
            <span class="ext-cell-name">
              <img v-if="row.icon" :src="row.icon" alt="" loading="lazy" />
              <span>
                <span :data-unique="row.kind === 'unique' || undefined">{{
                  row.label
                }}</span>
                <small v-if="row.label !== row.id">{{ row.id }}</small>
              </span>
            </span>
          </th>
          <td class="ext-look__muted" data-extra>{{ kindOf(row) }}</td>
          <td data-extra>{{ matchOf(row) }}</td>
          <td class="ext-table__num">
            <PriceTag :divines="priceOf(row)" />
          </td>
        </tr>
      </tbody>
    </table>
    <!-- A resposta aqui mesmo: só abre outra janela quem quer mais. -->
    <template v-if="current" #sheet>
      <AppDetailHeader
        :image="current.icon"
        :title="current.label"
        :unique="current.kind === 'unique'"
        :note="
          [current.label === current.id ? '' : current.id, kindOf(current)]
            .filter(Boolean)
            .join(', ')
        "
      >
        <template v-if="priceOf(current)" #actions>
          <PriceTag :divines="priceOf(current)" />
        </template>
      </AppDetailHeader>
      <section v-if="lines.length" class="ext-part">
        <ul class="ext-look__lines">
          <li v-for="line in lines" :key="line">{{ line }}</li>
        </ul>
      </section>
      <div class="ext-part ext-look__actions">
        <BuyButton
          v-if="BUYABLE[current.kind]"
          :item="current.id"
          :kind="BUYABLE[current.kind]!"
          :label="t('build_checker.gear.buy_unique')"
        />
        <AppButton
          v-if="openWidget"
          small
          icon="external"
          :label="t(`lookup.open.${current.kind}`)"
          @click="emit('open', current)"
        />
      </div>
    </template>
  </AppCatalogLayout>
</template>

<script setup lang="ts">
import { priceByName } from "../../adapters/ee2-data/known-uniques";
import {
  matchesSearch,
  searchHaystack,
  searchTerms,
} from "../../core/crafting/guide-search";
import type { LookupKind } from "../../core/lookup/lookup";
import type { BuyKind } from "../../core/trade/buy-query";
import { AppButton, AppCatalogLayout, AppDetailHeader } from "../components";
import { useOpenWidget } from "../composables/use-open-widget";
import { useExtI18n } from "../i18n";
import PriceTag from "../pricing/PriceTag.vue";
import BuyButton from "../trade/BuyButton.vue";
import { lookupState as state } from "./lookup-store";
import type { LookupRow } from "./use-lookup-index";

defineProps<{
  results: LookupRow[];
  /** A linha marcada, por onde o teclado e o clique passam. */
  active: number;
  current?: LookupRow;
  lines: readonly string[];
  sheetOpen: boolean;
}>();
const emit = defineEmits<{
  (event: "choose", index: number): void;
  (event: "open", row: LookupRow): void;
  (event: "update:sheetOpen", open: boolean): void;
}>();

const BUYABLE: Partial<Record<LookupKind, BuyKind>> = {
  unique: "unique",
  gem: "gem",
  base: "base",
  essence: "item",
  omen: "item",
  augment: "item",
};
const PRICE_NS: Partial<Record<LookupKind, "ITEM" | "GEM" | "UNIQUE">> = {
  unique: "UNIQUE",
  essence: "ITEM",
  omen: "ITEM",
  augment: "ITEM",
};

const { t } = useExtI18n();
const openWidget = useOpenWidget();

const kindOf = (row: LookupRow) =>
  [t(`lookup.kinds.${row.kind}`), row.detail].filter(Boolean).join(", ");

/** Achado pelo que faz, e não pelo nome: a linha do texto que bateu. */
function matchOf(row: LookupRow): string {
  const terms = searchTerms(state.query);

  if (matchesSearch(searchHaystack([row.label, row.id]), terms)) {
    return "";
  }

  return (
    row.lines().find((line) => matchesSearch(searchHaystack([line]), terms)) ??
    ""
  );
}

function priceOf(row: LookupRow): number | undefined {
  const namespace = PRICE_NS[row.kind];
  return namespace && priceByName(namespace, row.id);
}
</script>

<style scoped src="./lookup-shared.css"></style>

<style scoped>
.ext-look__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ext-space-2);
}
.ext-look__table [data-unique] {
  color: var(--ext-rarity-unique);
}
@container (max-width: 40rem) {
  .ext-look__table [data-extra] {
    display: none;
  }
}
.ext-look__lines {
  display: grid;
  gap: var(--ext-space-2);
}
</style>
