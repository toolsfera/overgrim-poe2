<template>
  <div class="ext-listings">
    <header class="ext-listings__head">
      <span class="ext-listings__muted">
        <span v-if="reference && !exchange" class="ext-listings__reference">
          {{ t("trade_dialog.reference") }}
          <PriceTag :divines="reference" />
        </span>
        <template v-if="rows?.length">
          {{ t("trade_dialog.found", { shown: rows.length, total }) }}
        </template>
      </span>
      <ExtButton
        small
        variant="ghost"
        icon="refresh"
        :loading="loading"
        :label="t('next_upgrade.again')"
        @click="search"
      />
      <ExtButton
        v-if="tradeUrl"
        small
        :href="tradeUrl"
        icon="external"
        :hint="t('next_upgrade.open_site_hint')"
        :label="t('next_upgrade.open_site')"
      />
    </header>
    <p v-if="!league" class="ext-listings__muted">
      {{ t("upgrade.no_league") }}
    </p>
    <ExtLoader
      v-else-if="loading && !rows"
      class="ext-listings__wait"
      :label="t('trade_dialog.searching')"
    />
    <ExtNote
      v-if="error"
      tone="warn"
      :text="t('next_upgrade.error', { message: error })"
    />

    <TradeExchange
      v-if="exchange && league"
      :item="target.ref"
      :tag="exchange"
      :league="league"
    />
    <template v-if="rows">
      <HideoutNotice :needs-login="false" />
      <p v-if="!rows.length && !tag" class="ext-listings__muted">
        {{ t("trade_dialog.none") }}
      </p>
      <template v-else-if="rows.length">
        <!-- O que não muda de um anúncio para outro aparece uma vez só. -->
        <p v-if="table.same.length" class="ext-listings__same">
          <span>{{ t("trade_dialog.same") }}</span>
          <b v-for="line in table.same" :key="line">{{ line }}</b>
        </p>
        <table class="ext-table ext-table--stack ext-listings__table">
          <thead>
            <tr>
              <th scope="col" :aria-sort="ariaSort('price')">
                <ExtSortHeader
                  :sort="sort"
                  k="price"
                  :label="t('trade_dialog.price')"
                  @sort="sortBy"
                />
              </th>
              <th v-if="stacked" scope="col" class="ext-table__num">
                {{ t("trade_dialog.stack") }}
              </th>
              <th v-if="leveled" scope="col" class="ext-table__num">
                {{ t("trade_dialog.level") }}
              </th>
              <th
                v-for="(column, i) in table.columns"
                :key="column.key"
                scope="col"
                class="ext-table__num ext-listings__stat"
                :aria-sort="ariaSort(modKeys[i])"
              >
                <ExtSortHeader
                  :sort="sort"
                  :k="modKeys[i]"
                  :label="labelOf(column.label)"
                  @sort="sortBy"
                />
              </th>
              <th scope="col">{{ t("trade_dialog.seller") }}</th>
              <th scope="col" />
            </tr>
          </thead>
          <tbody>
            <template v-for="row in sorted" :key="row.id">
              <tr>
                <td class="ext-listings__price" data-lead>
                  <PriceTag :amount="row.amount" :currency="row.currency" />
                  <small v-if="stacked && row.stack > 1">
                    {{ t("trade_dialog.each") }}
                    <PriceTag
                      :amount="row.amount / row.stack"
                      :currency="row.currency"
                    />
                  </small>
                </td>
                <td
                  v-if="stacked"
                  class="ext-table__num"
                  :data-label="t('trade_dialog.stack')"
                >
                  {{ row.stack }}×
                </td>
                <td
                  v-if="leveled"
                  class="ext-table__num"
                  :data-label="t('trade_dialog.level')"
                >
                  {{ row.level }}
                </td>
                <td
                  v-for="(cell, i) in row.cells"
                  :key="i"
                  class="ext-table__num ext-listings__value"
                  :data-label="labelOf(table.columns[i].label)"
                  :data-best="(cell && cell.value === best[i]) || undefined"
                  :title="
                    cell && cell.value === best[i]
                      ? t('trade_dialog.best')
                      : undefined
                  "
                >
                  {{ cell?.text ?? "" }}
                </td>
                <td
                  class="ext-listings__seller"
                  :data-label="t('trade_dialog.seller')"
                >
                  <span>{{ row.seller }}</span>
                  <small>{{ row.listed }}</small>
                </td>
                <td class="ext-listings__go">
                  <HideoutTravelButton
                    v-if="travelEnabled && row.hideoutToken"
                    :id="row.id"
                    :token="row.hideoutToken"
                  />
                  <ExtButton
                    v-else-if="row.buyUrl"
                    small
                    :href="row.buyUrl"
                    icon="external"
                    :hint="t('next_upgrade.buy_title')"
                    :label="t('next_upgrade.buy')"
                  />
                </td>
              </tr>
              <!-- Mods que só alguns anúncios têm (bases, corrompidos). -->
              <tr v-if="row.rest.length" class="ext-table__aside">
                <td :colspan="width">
                  <ul class="ext-listings__mods">
                    <li v-for="(mod, i) in row.rest" :key="i">{{ mod }}</li>
                  </ul>
                </td>
              </tr>
            </template>
          </tbody>
        </table>
      </template>
      <ExtButton
        v-if="pending.length"
        small
        class="ext-listings__more"
        icon="chevron-down"
        :loading="loadingMore"
        :label="t('next_upgrade.more')"
        @click="loadMore"
      />
    </template>
  </div>
</template>

<script lang="ts">
export default { name: "ExtTradeListings" };
</script>

<script setup lang="ts">
import { computed, onMounted } from "vue";
import { ITEM_BY_REF } from "@/assets/data";
import type { PricingResult } from "@/web/price-check/trade/pathofexile-trade";
import { ExtButton, ExtLoader, ExtNote, ExtSortHeader } from "../components";
import { listingDivines } from "../../adapters/ee2-data/listing-value";
import { priceByName } from "../../adapters/ee2-data/known-uniques";
import { tradeLineBetter } from "../../adapters/ee2-data/trade-stat-ref";
import {
  bestValues,
  listingTable,
  type ListingMod,
} from "../../core/trade/listing-columns";
import { useSort, type SortColumn } from "../composables/sort";
import { useExtI18n } from "../i18n";
import { travelEnabled } from "../pricing/hideout-travel";
import HideoutNotice from "../pricing/HideoutNotice.vue";
import HideoutTravelButton from "../pricing/HideoutTravelButton.vue";
import PriceTag from "../pricing/PriceTag.vue";
import { plainPriority } from "../pricing/priority-label";
import { describeTarget, type TradeTarget } from "./trade-store";
import TradeExchange from "./TradeExchange.vue";
import { useTradeSearch } from "./use-trade-search";

/** Anúncios de uma coisa pelo nome, do mais barato. Busca uma vez ao abrir: o clique foi no carrinho. */
const props = defineProps<{
  target: Exclude<TradeTarget, { kind: "slot" }>;
}>();
const { t } = useExtI18n();
const described = computed(() => describeTarget(props.target));
const query = computed(() => described.value.query);
/** Moeda, essência, presságio...: tem código na troca em quantidade. */
const tag = computed(() =>
  props.target.kind === "item"
    ? ITEM_BY_REF("ITEM", props.target.ref)?.[0]?.tradeTag
    : undefined,
);

const {
  league,
  loading,
  loadingMore,
  error,
  total,
  rows,
  pending,
  siteFor,
  tradeUrl,
  search,
  loadMore,
} = useTradeSearch(() => [query.value], rowOf);

/** Sem anúncio avulso, a caixa mostra a cotação no lugar da lista. */
const exchange = computed(() =>
  error.value || rows.value?.length === 0 ? tag.value : undefined,
);

onMounted(() => {
  search().catch(() => undefined);
});

/** Moeda, runa e presságio vêm em pilha: aí importa a quantidade e o preço de cada um. */
const stacked = computed(() => props.target.kind === "item");

/** Média do poe.ninja, em divines, para saber se o anúncio está caro. */
const reference = computed(() =>
  props.target.kind === "base"
    ? undefined
    : priceByName(
        ({ item: "ITEM", gem: "GEM", unique: "UNIQUE" } as const)[
          props.target.kind
        ],
        props.target.ref,
      ),
);

interface Listing {
  id: string;
  stack: number;
  level?: string;
  icon?: string;
  amount: number;
  currency: string;
  seller: string;
  listed: string;
  hideoutToken?: string;
  mods: ListingMod[];
  /** O site só com este vendedor, para comprar por lá. */
  buyUrl?: string;
}

function rowOf(result: PricingResult): Listing {
  const display = result.displayItem;
  const showMods =
    props.target.kind === "unique" || props.target.kind === "base";
  return {
    id: result.id,
    stack: result.stackSize ?? 1,
    icon: display?.icon?.url || described.value.icon,
    level:
      props.target.kind === "gem"
        ? result.level
        : props.target.kind === "base"
          ? result.itemLevel
          : undefined,
    amount: result.priceAmount,
    currency: result.priceCurrency,
    seller: result.accountName,
    listed: result.relativeDate,
    hideoutToken: result.hideoutToken,
    mods: showMods
      ? [
          ...(display?.implicitMods ?? []),
          ...(display?.explicitMods ?? []),
        ].map((line) => ({
          text: line.text,
          better: tradeLineBetter(line.hash, line.text),
        }))
      : [],
    buyUrl: result.accountName
      ? siteFor(sellerQuery(result.accountName))
      : undefined,
  };
}

const leveled = computed(() => rows.value?.some((row) => row.level) ?? false);

const table = computed(() =>
  listingTable((rows.value ?? []).map((row) => row.mods)),
);
const best = computed(() => bestValues(table.value));
/** O título da coluna: o texto do mod sem o número. */
const labelOf = plainPriority;
/** Preço, vendedor e botão, mais o que esta busca mostra. */
const width = computed(
  () =>
    3 +
    Number(stacked.value) +
    Number(leveled.value) +
    table.value.columns.length,
);

const view = computed(() =>
  (rows.value ?? []).map((row, i) => ({ ...row, ...table.value.rows[i] })),
);
type Row = (typeof view.value)[number];
const modKeys = ["mod0", "mod1", "mod2", "mod3", "mod4"] as const;
const modColumn = (i: number): SortColumn<Row> => ({
  value: (row) => row.cells[i]?.value,
  first: table.value.columns[i]?.better === -1 ? "asc" : "desc",
});
/** Sem escolha, fica a ordem do trade: do mais barato. */
const { sort, sorted, sortBy, ariaSort } = useSort(
  view,
  {
    price: { value: (row: Row) => listingDivines(row.amount, row.currency) },
    get mod0() {
      return modColumn(0);
    },
    get mod1() {
      return modColumn(1);
    },
    get mod2() {
      return modColumn(2);
    },
    get mod3() {
      return modColumn(3);
    },
    get mod4() {
      return modColumn(4);
    },
  },
  { key: "", direction: "asc" },
);

/** A mesma busca, só com os anúncios deste vendedor. */
function sellerQuery(account: string) {
  const { query: base, sort } = query.value;
  return {
    query: {
      ...base,
      filters: {
        ...base.filters,
        trade_filters: { filters: { account: { input: account } } },
      },
    },
    sort,
  };
}
</script>

<style scoped>
.ext-listings {
  display: grid;
  gap: var(--ext-space-3);
}
.ext-listings__muted {
  margin: 0;
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-listings__same {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ext-space-1) var(--ext-space-3);
  margin: 0;
  padding: var(--ext-space-2) var(--ext-space-3);
  border-radius: var(--ext-radius);
  background: var(--ext-surface);
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-listings__same b {
  color: var(--ext-rarity-magic);
  font-weight: normal;
}
.ext-listings__table {
  margin: 0;
}
.ext-listings__table small {
  display: block;
  color: var(--ext-muted);
  font-size: var(--ext-text-xs);
}
.ext-listings__table > thead th {
  vertical-align: bottom;
  font-size: var(--ext-text-sm);
}
/* O nome do atributo é comprido: quebra em até três linhas para a coluna ficar estreita. */
.ext-listings__stat {
  max-width: 9rem;
  line-height: 1.25;
}
.ext-listings__stat :deep(.ext-sorthead) {
  white-space: normal;
  text-align: right;
}
.ext-listings__price {
  color: var(--ext-gold);
  font-size: var(--ext-text-lg);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.ext-listings__value {
  color: var(--ext-rarity-magic);
}
.ext-listings__value[data-best] {
  color: var(--ext-verdict-run);
  font-weight: 600;
}
.ext-listings__seller > span {
  display: block;
  overflow: hidden;
  max-width: 12rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ext-listings__go {
  width: 1%;
  white-space: nowrap;
}
.ext-listings__mods {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr));
  gap: 0 var(--ext-space-4);
  margin: 0;
  padding: 0 0 var(--ext-space-2);
  color: var(--ext-rarity-magic);
  font-size: var(--ext-text-sm);
  list-style: none;
}
/* A altura de uma lista curta: a caixa não pula quando os anúncios chegam. */
.ext-listings__wait {
  min-height: 22rem;
}
.ext-listings__more {
  justify-self: center;
}
.ext-listings__reference {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-1);
  margin-inline-end: var(--ext-space-2);
}
.ext-listings__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-2);
}
.ext-listings__head > span {
  flex: 1 1 14rem;
}
</style>
