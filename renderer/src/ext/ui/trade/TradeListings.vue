<template>
  <div class="ext-listings">
    <header class="ext-listings__head">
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
      <!-- O preço vem primeiro: é por ele que se escolhe entre itens iguais. -->
      <ol v-else class="ext-listings__rows">
        <li v-for="row in rows" :key="row.id">
          <span class="ext-listings__price">
            <PriceTag :amount="row.amount" :currency="row.currency" />
            <small v-if="stacked && row.stack > 1">
              {{ t("trade_dialog.each") }}
              <PriceTag
                :amount="row.amount / row.stack"
                :currency="row.currency"
              />
            </small>
          </span>
          <span class="ext-listings__what">
            <b v-if="stacked">{{ row.stack }}×</b>
            <b v-else-if="row.level">{{
              t("trade_dialog.level_n", { n: row.level })
            }}</b>
          </span>
          <span class="ext-listings__seller">
            {{ row.seller }} <small>{{ row.listed }}</small>
          </span>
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
          <!-- Única e base mudam de um anúncio para outro: os mods entram embaixo. -->
          <ul v-if="row.mods.length" class="ext-listings__mods">
            <li v-for="(mod, i) in row.mods" :key="i">{{ mod }}</li>
          </ul>
        </li>
      </ol>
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
  display: grid;
  gap: var(--ext-space-3);
}
.ext-listings__muted {
  margin: 0;
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-listings__rows,
.ext-listings__mods {
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-listings__rows {
  display: grid;
  gap: var(--ext-space-1);
}
.ext-listings__rows > li {
  display: grid;
  grid-template-columns: 7rem 5rem minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--ext-space-1) var(--ext-space-3);
  padding: var(--ext-space-2) var(--ext-space-3);
  border-radius: var(--ext-radius);
  background: var(--ext-surface);
}
.ext-listings__rows > li:hover {
  background: var(--ext-hover);
}
.ext-listings__rows small {
  color: var(--ext-muted);
  font-size: var(--ext-text-xs);
}
.ext-listings__price {
  display: grid;
  color: var(--ext-gold);
  font-size: var(--ext-text-lg);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.ext-listings__what b {
  color: var(--ext-ink);
  font-weight: normal;
}
.ext-listings__seller {
  overflow: hidden;
  color: var(--ext-muted);
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ext-listings__mods {
  grid-column: 1 / -1;
  color: var(--ext-rarity-magic);
  font-size: var(--ext-text-sm);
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
