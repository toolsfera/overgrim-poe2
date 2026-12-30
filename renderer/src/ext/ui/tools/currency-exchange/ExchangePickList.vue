<template>
  <!-- Todos os favoritos com a taxa à vista; o clique só troca a ficha. -->
  <div v-if="rows.length" class="ext-pick-group">
    <h3>{{ t("tools_new.exchange.favorites") }}</h3>
    <div class="ext-pick-group__rows">
      <div v-for="row in rows" :key="row.key" class="ex-item">
        <AppSelectableRow
          :image="icon(row.pair[0])"
          :name="label(row.pair[0])"
          :note="t('tools_new.exchange.in', [label(row.pair[1])])"
          :selected="row.active"
          @click="emit('pick', row.pair)"
        >
          <template #end>
            <span class="ex-item__rate">
              {{ row.trend ? rate(row.trend.latest.rate) : "–" }}
              <small
                v-if="row.trend?.change != null"
                class="ex-change"
                :data-trend="direction(row.trend.change)"
                >{{ formatChange(row.trend.change) }}</small
              >
            </span>
          </template>
        </AppSelectableRow>
        <AppButton
          icon-only
          small
          variant="ghost"
          icon="close"
          :label="t('tools_new.exchange.unfavorite')"
          @click="emit('toggle-favorite', row.pair)"
        />
      </div>
    </div>
  </div>
  <div class="ext-pick-group">
    <h3>{{ t("tools_new.exchange.other_pair") }}</h3>
    <AppField :label="t('tools_new.exchange.from')">
      <AppSelect
        :model-value="from"
        @update:model-value="emit('update:from', $event)"
      >
        <option v-for="id in currencies" :key="id" :value="id">
          {{ label(id) }}
        </option>
      </AppSelect>
    </AppField>
    <AppField :label="t('tools_new.exchange.to')">
      <AppSelect
        :model-value="to"
        @update:model-value="emit('update:to', $event)"
      >
        <option
          v-for="id in currencies"
          :key="id"
          :value="id"
          :disabled="id === from"
        >
          {{ label(id) }}
        </option>
      </AppSelect>
    </AppField>
    <div class="ex-row">
      <AppButton
        icon="swap"
        :label="t('tools_new.exchange.swap')"
        @click="emit('swap')"
      />
      <AppButton
        v-if="!favorited"
        icon="star"
        :disabled="!from || !to || from === to"
        :label="t('tools_new.exchange.favorite')"
        @click="emit('toggle-favorite', [from, to])"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import type { PairTrend } from "../../../core/tools/public-market";
import {
  AppButton,
  AppField,
  AppSelect,
  AppSelectableRow,
} from "../../components";
import { useExtI18n } from "../../i18n";
import { useExchangeFormat } from "./use-exchange-format";

type Pair = [from: string, to: string];

defineProps<{
  /** Os pares favoritos, com a taxa de cada um. */
  rows: Array<{
    key: string;
    pair: Pair;
    trend: PairTrend | null;
    active: boolean;
  }>;
  currencies: string[];
  from: string;
  to: string;
  favorited: boolean;
}>();
const emit = defineEmits<{
  (event: "pick" | "toggle-favorite", pair: Pair): void;
  (event: "swap"): void;
  (event: "update:from" | "update:to", id: string): void;
}>();

const { t } = useExtI18n();
const { label, icon, rate, direction, formatChange } = useExchangeFormat();
</script>

<style scoped src="./exchange-shared.css"></style>

<style scoped>
.ex-row {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ext-space-2);
}
.ex-change[data-trend="up"] {
  color: var(--ext-verdict-run);
}
.ex-change[data-trend="down"] {
  color: var(--ext-verdict-skip);
}
.ex-item {
  display: flex;
  align-items: center;
  gap: var(--ext-space-1);
  min-width: 0;
}
.ex-item__rate {
  display: grid;
  flex: none;
  color: var(--ext-ink);
  font-variant-numeric: tabular-nums;
  line-height: 1.35;
  text-align: end;
}
</style>
