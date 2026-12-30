<template>
  <div class="ext-parts">
    <section class="ext-part" data-tone="soft">
      <h4>{{ t("tools_new.exchange.history") }}</h4>
      <table class="ext-table">
        <thead>
          <tr>
            <th>{{ t("tools_new.exchange.hour") }}</th>
            <th class="ext-table__num">
              {{ t("tools_new.exchange.rate") }}
            </th>
            <th class="ext-table__num">
              {{ t("tools_new.exchange.volume", [label(from)]) }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in trend.quotes" :key="row.hour">
            <td>{{ date(row.hour) }}</td>
            <td class="ext-table__num">{{ rate(row.rate) }}</td>
            <td class="ext-table__num">
              {{ formatNumber(row.fromVolume, locale) }}
            </td>
          </tr>
        </tbody>
      </table>
    </section>
    <section class="ext-part" data-tone="soft">
      <h4>
        {{ t("tools_new.exchange.window", [trend.quotes.length]) }}
      </h4>
      <AppKeyValueList :facts="summary" />
      <p v-if="newestHour" class="ex-muted">
        {{ t("tools_new.exchange.as_of", [league, date(newestHour)]) }}
        <template v-if="updatedAt">
          {{ t("tools_new.exchange.updated", [time(updatedAt)]) }}
        </template>
      </p>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import type { PairTrend } from "../../../core/tools/public-market";
import { AppKeyValueList } from "../../components";
import { formatNumber, useExtI18n } from "../../i18n";
import { useExchangeFormat } from "./use-exchange-format";

const props = defineProps<{
  trend: PairTrend;
  from: string;
  league: string;
  newestHour?: number;
  /** Quando a tela buscou, em milissegundos; 0 = ainda não. */
  updatedAt: number;
}>();

const { t, locale } = useExtI18n();
const { label, rate, date, time, formatChange } = useExchangeFormat();

const summary = computed(() => {
  const rates = props.trend.quotes.map((quote) => quote.rate);
  const fact = (key: string, value: string) => ({
    label: t(`tools_new.exchange.${key}`),
    value,
  });
  return [
    fact("now", rate(props.trend.latest.rate)),
    fact("highest", rate(Math.max(...rates))),
    fact("lowest", rate(Math.min(...rates))),
    ...(props.trend.change === null
      ? []
      : [fact("change", formatChange(props.trend.change))]),
  ];
});
</script>

<style scoped src="./exchange-shared.css"></style>
