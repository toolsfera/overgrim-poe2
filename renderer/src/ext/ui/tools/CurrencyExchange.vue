<template>
  <AppView :title="t('tools_new.exchange.title')" art="currency-exchange" sized>
    <template #actions>
      <AppButton
        class="ex-icon-btn"
        :disabled="busy"
        :hint="t('tools_new.refresh')"
        :aria-label="t('tools_new.refresh')"
        @click="refresh"
        ><AppIcon name="refresh" :spin="busy"
      /></AppButton>
    </template>
    <p v-if="busy" class="ex-muted" role="status">
      {{ t("tools_new.loading") }}
    </p>
    <p v-if="error" role="alert">{{ t("tools_new.error", [error]) }}</p>
    <AppMasterDetail v-if="currencies.length" ref="layout" class="ex">
      <template #list>
        <ExchangePickList
          v-model:from="from"
          v-model:to="to"
          :rows="rows"
          :currencies="currencies"
          :favorited="favorited"
          @pick="pick"
          @toggle-favorite="toggleFavorite"
          @swap="swap"
        />
      </template>

      <!-- O par escolhido: quanto vale, quanto dá para o que se tem e para onde foi. -->
      <div v-if="trend">
        <section class="ext-part ex-main">
          <div class="ex-main__head">
            <p>
              <small>{{ t("tools_new.exchange.worth", [label(from)]) }}</small>
              <strong class="ex-big"
                >{{ rate(trend.latest.rate) }} {{ label(to) }}</strong
              >
              <small>{{
                t("tools_new.exchange.inverse", [
                  label(to),
                  rate(1 / trend.latest.rate),
                  label(from),
                ])
              }}</small>
            </p>
            <label class="ex-convert">
              <small>{{ t("tools_new.exchange.convert") }}</small>
              <span>
                <AppInput
                  v-model.number="amount"
                  class="ex-amount"
                  type="number"
                  min="0"
                  :aria-label="t('tools_new.exchange.amount')"
                />
                {{ label(from) }} =
                <strong>{{ rate(units * trend.latest.rate) }}</strong>
                {{ label(to) }}
              </span>
            </label>
          </div>
          <ExchangeChart :trend="trend" :from="from" />
        </section>
        <ExchangeHistory
          :trend="trend"
          :from="from"
          :league="league"
          :newest-hour="newestHour"
          :updated-at="updatedAt"
        />
      </div>
      <AppEmptyState
        v-else
        scene="price"
        compact
        :headline="t('empty_state.price_headline')"
        :title="t('tools_new.exchange.no_pair')"
      />
    </AppMasterDetail>
    <p v-else-if="!busy && !error">
      {{ t("tools_new.exchange.no_data", [league]) }}
    </p>
  </AppView>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, useTemplateRef, watch } from "vue";
import { useToolStorage } from "../../adapters/host/tool-storage";
import { pairTrend } from "../../core/tools/public-market";
import { useExtI18n } from "../i18n";
import AppView from "../layouts/AppView.vue";
import {
  AppButton,
  AppEmptyState,
  AppIcon,
  AppInput,
  AppMasterDetail,
} from "../components";
import ExchangeChart from "./currency-exchange/ExchangeChart.vue";
import ExchangeHistory from "./currency-exchange/ExchangeHistory.vue";
import ExchangePickList from "./currency-exchange/ExchangePickList.vue";
import { useExchangeFormat } from "./currency-exchange/use-exchange-format";
import { useExchangeMarket } from "./currency-exchange/use-exchange-market";

const { t } = useExtI18n();
const { label, rate } = useExchangeFormat();
const {
  league,
  hours,
  busy,
  error,
  updatedAt,
  markets,
  currencies,
  newestHour,
  refresh,
} = useExchangeMarket(label);
const from = ref("");
const to = ref("");
const amount = ref<number | string>(1);
const favorites = useToolStorage<[string, string][] | null>(
  "exchange-favorites",
  [],
);
type Pair = [from: string, to: string];
const trendOf = ([first, second]: Pair) =>
  pairTrend(hours.value, league.value, first, second);
const trend = computed(() => trendOf([from.value, to.value]));
/** Campo vazio ou inválido conta como uma unidade, para a taxa não sumir. */
const units = computed(() =>
  typeof amount.value === "number" && amount.value >= 0 ? amount.value : 1,
);
const samePair = (first: Pair, second: Pair) =>
  first[0] === second[0] && first[1] === second[1];
const rows = computed(() =>
  (favorites.value ?? []).map((pair) => {
    const pairNow = trendOf(pair);
    return {
      key: pair.join(":"),
      pair,
      trend: pairNow,
      active: samePair(pair, [from.value, to.value]),
    };
  }),
);
const layout = useTemplateRef("layout");

function pick(pair: Pair) {
  [from.value, to.value] = pair;
  return layout.value?.reveal();
}

const favorited = computed(() => rows.value.some((row) => row.active));

function swap() {
  [from.value, to.value] = [to.value, from.value];
}

function toggleFavorite(pair: Pair) {
  const list = favorites.value ?? [];
  const others = list.filter((saved) => !samePair(saved, pair));
  favorites.value =
    others.length < list.length ? others : [...list.slice(-11), pair];
}

watch(currencies, (available) => {
  if (available.includes(from.value) && available.includes(to.value)) {
    return;
  }

  // Abre no primeiro favorito que tem negociação nesta liga.
  const favorite = rows.value.find((row) => row.trend)?.pair;

  if (favorite) {
    [from.value, to.value] = favorite;
    return;
  }

  const first =
    markets.value.find((market) =>
      market.market_pair.every((id) =>
        /\bCurrency(?:ModValues|AddModToRare)$/.test(id),
      ),
    ) ?? markets.value[0];

  if (first) {
    [from.value, to.value] = first.market_pair;
  }
});

onMounted(refresh);
</script>

<style scoped src="./currency-exchange/exchange-shared.css"></style>

<style scoped>
.ex {
  --ext-list: clamp(16rem, 28cqi, 20rem);
}
.ex-icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 2rem;
  height: 2rem;
  padding: 0 var(--ext-space-2);
}
.ex-main__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--ext-space-3) var(--ext-space-5);
}
.ex-main__head p,
.ex-convert {
  display: grid;
  gap: var(--ext-space-1);
}
.ex-main small {
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ex-big {
  color: var(--ext-gold);
  font: normal 1.875rem/1.2 var(--ext-font-display);
}
.ex-amount {
  width: 5rem;
  margin-inline-end: var(--ext-space-1);
  vertical-align: middle;
}
</style>
