<template>
  <section class="ext-swap">
    <p>{{ t("trade_dialog.exchange.why") }}</p>
    <template v-if="costs.length">
      <AppField
        class="ext-swap__amount"
        :label="t('trade_dialog.exchange.want')"
      >
        <AppInput
          v-model.number="amount"
          type="number"
          min="1"
          inputmode="numeric"
        />
      </AppField>
      <ul>
        <li v-for="cost in costs" :key="cost.currency">
          <small>{{ t("trade_dialog.exchange.costs") }}</small>
          <PriceTag :amount="cost.amount" :currency="cost.currency" />
        </li>
      </ul>
      <small>
        {{ t("trade_dialog.exchange.source") }}
        <template v-if="change">{{
          t("trade_dialog.exchange.change", [change])
        }}</template>
      </small>
    </template>
    <div class="ext-swap__go">
      <AppButton
        :href="site"
        icon="external"
        :label="t('trade_dialog.exchange.site')"
      />
      <AppButton
        v-if="openWidget"
        icon="swap"
        :label="t('trade_dialog.exchange.rates')"
        @click="openRates"
      />
    </div>
  </section>
</template>

<script lang="ts">
export default { name: "ExtTradeExchange" };

/** As moedas em que se costuma pagar: o código do trade e o nome nos dados. */
const PAY = [
  ["exalted", "Exalted Orb"],
  ["chaos", "Chaos Orb"],
  ["divine", "Divine Orb"],
] as const;
</script>

<script setup lang="ts">
import { computed, ref } from "vue";
import { usePoeninja } from "../../adapters/ee2/prices";
import { poeWebApi } from "../../adapters/ee2/config";
import { AppButton, AppField, AppInput } from "../components";
import { useOpenWidget } from "../composables/use-open-widget";
import { useExtI18n } from "../i18n";
import PriceTag from "../pricing/PriceTag.vue";
import { formatChange } from "../uniques/format";
import { tradeTarget } from "./trade-store";

/** Moeda e material não viram anúncio comum: em vez de "ninguém vende", quanto custa trocar. */
const props = defineProps<{
  /** Nome em inglês. */
  item: string;
  /** O código dele na troca em quantidade do trade. */
  tag: string;
  league: string;
}>();
const { t, locale } = useExtI18n();
const openWidget = useOpenWidget();
const ninja = usePoeninja();
ninja.queuePricesFetch();

const amount = ref<number | string>(1);
const units = computed(() =>
  typeof amount.value === "number" && amount.value > 0 ? amount.value : 1,
);

function divines(name: string): number | undefined {
  // Ler a taxa refaz a conta quando os preços chegam.
  if (!ninja.xchgRate.value) {
    return undefined;
  }

  if (name === "Divine Orb") {
    return 1;
  }

  return ninja.findPriceByQuery({ ns: "ITEM", name, variant: undefined })
    ?.primaryValue;
}

const costs = computed(() => {
  const each = divines(props.item);

  if (!each) {
    return [];
  }

  return PAY.flatMap(([currency, name]) => {
    const paid = name === props.item ? undefined : divines(name);
    return paid ? [{ currency, amount: (each / paid) * units.value }] : [];
  });
});
const change = computed(() => {
  const total = ninja.findPriceByQuery({
    ns: "ITEM",
    name: props.item,
    variant: undefined,
  })?.sparkline?.totalChange;
  return total ? formatChange(total, locale.value) : "";
});

const site = computed(() => {
  const query = {
    exchange: {
      status: { option: "online" },
      have: [props.tag === "exalted" ? "divine" : "exalted"],
      want: [props.tag],
    },
  };
  return `https://${poeWebApi()}/trade2/exchange/poe2/${encodeURIComponent(props.league)}?q=${encodeURIComponent(JSON.stringify(query))}`;
});

function openRates() {
  tradeTarget.value = undefined;
  openWidget?.("ext-currency-exchange");
}
</script>

<style scoped>
.ext-swap {
  display: grid;
  gap: var(--ext-space-3);
  padding: var(--ext-pad-part);
  border-radius: var(--ext-radius);
  background: var(--ext-surface);
}
.ext-swap p {
  margin: 0;
}
.ext-swap__amount {
  max-width: 10rem;
}
.ext-swap ul {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
  gap: var(--ext-space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-swap li {
  display: grid;
  gap: var(--ext-space-1);
  padding: var(--ext-pad-row);
  border-radius: var(--ext-radius);
  background: var(--ext-cell);
  color: var(--ext-gold);
  font-size: var(--ext-text-title);
}
.ext-swap small {
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-swap__go {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ext-space-2);
}
</style>
