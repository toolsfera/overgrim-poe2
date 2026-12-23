<template>
  <div class="ext-listings">
    <p v-if="!league" class="ext-listings__muted">
      {{ t("upgrade.no_league") }}
    </p>
    <p v-else-if="loading && !rows" class="ext-listings__muted" role="status">
      <ExtIcon name="spinner" spin />
      {{ t("trade_dialog.searching") }}
    </p>
    <ExtNote
      v-if="error"
      tone="warn"
      :text="t('next_upgrade.error', { message: error })"
    />

    <template v-if="rows">
      <HideoutNotice :needs-login="rows.length > 0 && !signedIn" />
      <p v-if="!rows.length" class="ext-listings__muted">
        {{ t("trade_dialog.none") }}
      </p>
      <table v-else class="ext-listings__table">
        <thead>
          <tr>
            <th>{{ stacked ? t("trade_dialog.amount") : "" }}</th>
            <th>{{ t("trade_dialog.seller") }}</th>
            <th class="ext-listings__num">{{ t("trade_dialog.price") }}</th>
            <th v-if="stacked" class="ext-listings__num">
              {{ t("trade_dialog.each") }}
            </th>
            <th />
          </tr>
        </thead>
        <tbody>
          <template v-for="row in rows" :key="row.id">
            <tr>
              <td>
                <span class="ext-listings__item">
                  <img v-if="row.icon" :src="row.icon" alt="" />
                  <template v-if="stacked">{{ row.stack }}×</template>
                  <template v-else-if="row.level">{{
                    t("trade_dialog.level_n", { n: row.level })
                  }}</template>
                </span>
              </td>
              <td>
                <span class="ext-listings__seller">{{ row.seller }}</span>
                <span class="ext-listings__muted">{{ row.listed }}</span>
              </td>
              <td class="ext-listings__price ext-listings__num">
                <PriceTag :amount="row.amount" :currency="row.currency" />
              </td>
              <td v-if="stacked" class="ext-listings__muted ext-listings__num">
                <PriceTag
                  :amount="row.amount / row.stack"
                  :currency="row.currency"
                />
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
            <!-- Única e base mudam de um anúncio para outro: os mods entram embaixo. -->
            <tr v-if="row.mods.length" class="ext-listings__mods">
              <td :colspan="columns">
                <span v-for="(mod, i) in row.mods" :key="i">{{ mod }}</span>
              </td>
            </tr>
          </template>
        </tbody>
      </table>
    </template>

    <footer class="ext-listings__foot">
      <span class="ext-listings__muted">
        <span v-if="reference" class="ext-listings__reference">
          {{ t("trade_dialog.reference") }}
          <PriceTag :divines="reference" />
        </span>
        <template v-if="rows?.length">
          {{ t("trade_dialog.found", { shown: rows.length, total }) }}
        </template>
      </span>
      <ExtButton
        v-if="pending.length"
        small
        variant="ghost"
        icon="chevron-down"
        :loading="loadingMore"
        :label="t('next_upgrade.more')"
        @click="loadMore"
      />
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
    </footer>
  </div>
</template>

<script lang="ts">
export default { name: "ExtTradeListings" };
</script>

<script setup lang="ts">
import { computed, onMounted } from "vue";
import type { PricingResult } from "@/web/price-check/trade/pathofexile-trade";
import { ExtButton, ExtIcon, ExtNote } from "../components";
import { priceByName } from "../../adapters/ee2-data/known-uniques";
import { useExtI18n } from "../i18n";
import { travelEnabled } from "../pricing/hideout-travel";
import HideoutNotice from "../pricing/HideoutNotice.vue";
import HideoutTravelButton from "../pricing/HideoutTravelButton.vue";
import PriceTag from "../pricing/PriceTag.vue";
import { describeTarget, type TradeTarget } from "./trade-store";
import { useTradeSearch } from "./use-trade-search";

/** Anúncios de uma coisa pelo nome, do mais barato. Busca uma vez ao abrir: o clique foi no carrinho. */
const props = defineProps<{
  target: Exclude<TradeTarget, { kind: "slot" }>;
}>();
const { t } = useExtI18n();
const described = computed(() => describeTarget(props.target));
const query = computed(() => described.value.query);

const {
  league,
  loading,
  loadingMore,
  error,
  total,
  rows,
  pending,
  signedIn,
  siteFor,
  tradeUrl,
  search,
  loadMore,
} = useTradeSearch(() => [query.value], rowOf);

onMounted(() => {
  search().catch(() => undefined);
});

/** Moeda, runa e presságio vêm em pilha: aí importa a quantidade e o preço de cada um. */
const stacked = computed(() => props.target.kind === "item");
const columns = computed(() => (stacked.value ? 5 : 4));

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
  mods: string[];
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
        ].map((line) => line.text)
      : [],
    buyUrl: result.accountName
      ? siteFor(sellerQuery(result.accountName))
      : undefined,
  };
}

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
  display: flex;
  flex-direction: column;
  gap: var(--ext-space-2);
}
.ext-listings__muted {
  margin: 0;
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-listings__table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.9375rem;
  font-variant-numeric: tabular-nums;
}
.ext-listings__table th {
  padding: var(--ext-space-1) var(--ext-space-2);
  color: var(--ext-muted);
  font-size: 0.8125rem;
  font-weight: normal;
  text-align: start;
}
.ext-listings__table td {
  padding: var(--ext-space-2);
  border-top: 1px solid var(--ext-line);
}
.ext-listings__table .ext-listings__num {
  text-align: end;
}
.ext-listings__price {
  color: var(--ext-gold);
  white-space: nowrap;
}
.ext-listings__item {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-2);
}
.ext-listings__item img {
  width: 2.25rem;
  height: 2.25rem;
  object-fit: contain;
}
.ext-listings__reference {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-1);
  margin-inline-end: var(--ext-space-2);
}
.ext-listings__seller {
  margin-inline-end: var(--ext-space-2);
}
.ext-listings__go {
  text-align: end;
  white-space: nowrap;
}
.ext-listings__mods td {
  padding-top: 0;
  border-top: 0;
  color: var(--ext-rarity-magic);
  font-size: 0.8125rem;
}
.ext-listings__mods span {
  display: block;
}
.ext-listings__foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-2);
  padding-top: var(--ext-space-2);
}
.ext-listings__foot > span {
  flex: 1 1 14rem;
}
</style>
