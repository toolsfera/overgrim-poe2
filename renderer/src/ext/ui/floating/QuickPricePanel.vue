<template>
  <section class="ext-theme ext-float ext-qp">
    <!-- Fora do overlay só ficam os itens vigiados, com o preço: dá para acompanhar jogando. -->
    <template v-if="active">
      <header>
        <h2>{{ t("floating.price.title") }}</h2>
      </header>
      <AppInput
        v-model="query"
        type="search"
        :placeholder="t('floating.price.search')"
        :aria-label="t('floating.price.search')"
        @keydown.enter="found[0] && keep(found[0])"
      />
    </template>

    <section v-for="group in groups" :key="group.key" class="ext-qp__group">
      <div v-if="active && group.key !== 'found'" class="ext-qp__title">
        <h3>{{ t(`floating.price.${group.key}`) }}</h3>
        <AppButton
          v-if="group.key === 'watching'"
          small
          variant="ghost"
          icon="eraser"
          :label="t('floating.price.clear')"
          @click="clearPricePins"
        />
      </div>
      <ul class="ext-float__list">
        <li v-for="row in group.rows" :key="row.key">
          <button
            type="button"
            class="ext-float__row"
            :title="t('trade_dialog.buy', { name: row.info.name })"
            @click="openTradeDialog({ kind: row.kind, ref: row.info.refName })"
          >
            <AppItemSlot size="2.25rem" :image="row.icon" icon="gem" />
            <span class="ext-float__name">
              {{ row.info.name }}
              <small v-if="active && row.detail">{{ row.detail }}</small>
            </span>
            <span class="ext-qp__price">
              <PriceTag v-if="row.price" v-bind="row.price" />
              <span v-else class="ext-float__muted">{{
                t("floating.price.none")
              }}</span>
              <small
                v-if="row.change"
                :data-trend="row.change > 0 ? 'up' : 'down'"
                :title="t('floating.price.change')"
                >{{ formatChange(row.change, locale) }}</small
              >
            </span>
          </button>
          <template v-if="active">
            <BuyButton :item="row.info.refName" :kind="row.kind" />
            <AppButton
              icon-only
              small
              variant="ghost"
              icon="pushpin"
              class="ext-qp__watch"
              :aria-pressed="row.pinned"
              :label="
                t(
                  row.pinned ? 'floating.price.remove' : 'floating.price.keep',
                  [row.info.name],
                )
              "
              @click="row.pinned ? removePricePin(row.pin) : keep(row.info)"
            />
          </template>
        </li>
      </ul>
    </section>

    <AppEmptyState
      v-if="searching && !found.length"
      compact
      scene="search"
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
    <p v-else-if="active && !pricePins.length" class="ext-float__muted">
      {{ t("floating.price.how") }}
    </p>
  </section>
</template>

<script lang="ts">
export default { name: "ExtQuickPricePanel" };
</script>

<script setup lang="ts">
import { computed, ref } from "vue";
import type { BaseType } from "@/assets/data";
import { usePoeninja } from "../../adapters/ee2/prices";
import type { BuyKind } from "../../core/trade/buy-query";
import { localBaseName } from "../../adapters/ee2-data/known-uniques";
import { AppButton, AppEmptyState, AppInput, AppItemSlot } from "../components";
import { useExtI18n } from "../i18n";
import PriceTag from "../pricing/PriceTag.vue";
import BuyButton from "../trade/BuyButton.vue";
import { openTradeDialog } from "../trade/trade-store";
import { formatChange } from "../uniques/format";
import {
  addPricePin,
  clearPricePins,
  findPriceable,
  mainCurrencies,
  pricePins,
  removePricePin,
  type PricePin,
} from "./price-pins";

/**
 * Preço rápido: digita o nome, vê o preço. O alfinete deixa o item na lista, que continua à vista
 * durante o jogo; clicar no nome abre os anúncios por cima, e fechar volta para cá. Sem busca, as
 * moedas mais usadas já aparecem com o preço.
 */
const props = defineProps<{ active: boolean }>();
const { t, locale } = useExtI18n();
const ninja = usePoeninja();
ninja.queuePricesFetch();

const query = ref("");
const found = computed(() => findPriceable(query.value));
const searching = computed(() => props.active && Boolean(query.value.trim()));

const KIND: Partial<Record<BaseType["namespace"], BuyKind>> = {
  UNIQUE: "unique",
  GEM: "gem",
};
const DIVINE = "Divine Orb";

function marketOf(info: BaseType) {
  // Ler a taxa refaz a conta quando os preços chegam.
  const rate = ninja.xchgRate.value;

  if (!rate) {
    return {};
  }

  // "1 divino" não diz nada: o divino aparece na moeda menor.
  if (info.refName === DIVINE) {
    return {
      price: { amount: rate, currency: ninja.xchgRateCurrency.value?.id },
    };
  }

  const market = ninja.findPriceByQuery({
    ns: info.namespace,
    name: info.refName,
    variant: info.unique?.base,
  });
  return {
    price: market ? { divines: market.primaryValue } : undefined,
    change: Math.round(market?.sparkline?.totalChange ?? 0),
  };
}

const isPinned = (info: BaseType) =>
  pricePins.value.some(
    (pin) => pin.ns === info.namespace && pin.ref === info.refName,
  );

function rowOf(info: BaseType) {
  // Moeda e runa também têm `craftable`: base é só o que não se troca em pilha.
  const kind: BuyKind =
    KIND[info.namespace] ??
    (info.craftable && !info.tradeTag ? "base" : "item");
  return {
    key: `${info.namespace}:${info.refName}`,
    info,
    kind,
    pin: { ns: info.namespace, ref: info.refName } as PricePin,
    pinned: isPinned(info),
    icon: info.icon?.startsWith("https://") ? info.icon : undefined,
    detail: info.unique ? localBaseName(info.unique.base) : "",
    ...marketOf(info),
  };
}

const groups = computed(() => {
  const lists: Array<[key: string, items: BaseType[]]> = searching.value
    ? [["found", found.value]]
    : [
        ["watching", pricePins.value.map((pin) => pin.info)],
        [
          "main",
          props.active
            ? mainCurrencies().filter((info) => !isPinned(info))
            : [],
        ],
      ];
  return lists
    .filter(([, items]) => items.length)
    .map(([key, items]) => ({ key, rows: items.map(rowOf) }));
});

function keep(info: BaseType) {
  addPricePin(info);
  query.value = "";
}
</script>

<style src="./floating.css"></style>
<style scoped>
.ext-qp {
  gap: var(--ext-space-3);
}
.ext-qp__group {
  display: grid;
  gap: var(--ext-space-1);
}
.ext-qp__title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: var(--ext-control-sm);
}
.ext-qp__title h3 {
  margin: 0;
  color: var(--ext-muted);
  font: normal var(--ext-text-md) var(--ext-font-display);
}
.ext-qp__price {
  display: grid;
  flex: none;
  justify-items: end;
  line-height: 1.3;
}
.ext-qp__price [data-trend="up"] {
  color: var(--ext-verdict-run);
}
.ext-qp__price [data-trend="down"] {
  color: var(--ext-verdict-skip);
}
.ext-qp__watch[aria-pressed="true"] {
  color: var(--ext-gold);
}
</style>
