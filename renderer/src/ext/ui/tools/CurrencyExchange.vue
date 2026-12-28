<template>
  <ToolPanel :title="t('tools_new.exchange.title')" banner="currency-exchange">
    <template #actions>
      <ExtButton
        class="ex-icon-btn"
        :disabled="busy"
        :hint="t('tools_new.refresh')"
        :aria-label="t('tools_new.refresh')"
        @click="refresh"
        ><ExtIcon name="refresh" :spin="busy"
      /></ExtButton>
    </template>
    <p v-if="busy" class="ex-muted" role="status">
      {{ t("tools_new.loading") }}
    </p>
    <p v-if="error" role="alert">{{ t("tools_new.error", [error]) }}</p>
    <div v-if="currencies.length" class="ex-cols">
      <!-- O par da linha escolhida: taxa, variação e gráfico. -->
      <section v-if="trend" class="ex-main">
        <div class="ex-main__head">
          <p class="ex-big">
            <ExtInput
              v-model.number="amount"
              class="ex-amount"
              type="number"
              min="0"
              :aria-label="t('tools_new.exchange.amount')"
            />
            {{ label(from) }} = {{ rate(units * trend.latest.rate) }}
            {{ label(to) }}
          </p>
          <span
            v-if="trend.change !== null"
            class="ex-change"
            :data-trend="direction(trend.change)"
            >{{ formatChange(trend.change) }}
            <small>{{
              t("tools_new.exchange.window", [trend.quotes.length])
            }}</small></span
          >
        </div>
        <p class="ex-muted">
          {{
            t("tools_new.exchange.inverse", [
              label(to),
              rate(1 / trend.latest.rate),
              label(from),
            ])
          }}
          · {{ t("tools_new.exchange.chart_unit", [label(to), label(from)]) }}
        </p>
        <div v-if="chart" class="ex-chart-box">
          <svg
            class="ex-chart"
            :viewBox="`0 0 ${CHART_W} ${CHART_H}`"
            role="img"
            :aria-label="t('tools_new.exchange.trend')"
          >
            <g class="ex-chart__grid">
              <line
                v-for="tick in chart.yTicks"
                :key="`g-${tick.y}`"
                :x1="CHART_PAD_LEFT"
                :x2="CHART_W - CHART_PAD_RIGHT"
                :y1="tick.y"
                :y2="tick.y"
              />
            </g>
            <g class="ex-chart__axes">
              <text
                v-for="tick in chart.yTicks"
                :key="`y-${tick.y}`"
                :x="CHART_PAD_LEFT - 8"
                :y="tick.y + 4"
                text-anchor="end"
              >
                {{ rate(tick.value) }}
              </text>
              <text
                v-for="tick in chart.xTicks"
                :key="`x-${tick.hour}`"
                :x="tick.x"
                :y="CHART_H - 8"
                text-anchor="middle"
              >
                {{ shortTime(tick.hour) }}
              </text>
            </g>
            <polyline
              v-for="(seg, si) in chart.segments"
              :key="`s-${si}`"
              :points="
                seg.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')
              "
            />
            <circle
              v-for="pt in chart.points"
              :key="`p-${pt.hour}`"
              :cx="pt.x"
              :cy="pt.y"
              r="3.5"
              class="ex-chart__dot"
            >
              <title>
                {{ date(pt.hour) }} — {{ rate(pt.rate) }} ({{
                  formatNumber(pt.fromVolume, locale)
                }}
                {{ label(from) }})
              </title>
            </circle>
          </svg>
          <p v-if="chart.singlePoint" class="ex-muted">
            {{ t("tools_new.exchange.single_point") }}
          </p>
          <p v-else-if="chart.gaps" class="ex-muted">
            {{ t("tools_new.exchange.gaps_note", [chart.gaps]) }}
          </p>
        </div>
      </section>
      <ExtEmptyState
        v-else
        scene="price"
        compact
        :headline="t('empty_state.price_headline')"
        :title="t('tools_new.exchange.no_pair')"
      />

      <div class="ex-side">
        <!-- Todos os favoritos com a taxa à vista; o clique só troca o gráfico. -->
        <ul v-if="rows.length" class="ex-list">
          <li
            v-for="row in rows"
            :key="row.key"
            class="ex-item"
            :class="{ 'ex-item--active': row.active }"
          >
            <button
              type="button"
              class="ex-item__pick"
              :aria-pressed="row.active"
              @click="[from, to] = row.pair"
            >
              <span class="ex-item__pair">
                <template v-for="(id, side) in row.pair" :key="id">
                  <ExtIcon name="arrow-right" v-if="side" />
                  <img v-if="icon(id)" :src="icon(id)" alt="" />
                  <span class="ex-item__name" :title="label(id)">{{
                    label(id)
                  }}</span>
                </template>
              </span>
              <svg
                class="ex-item__spark"
                viewBox="0 0 60 20"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <polyline v-if="row.points" :points="row.points" />
              </svg>
              <strong class="ex-item__rate">{{
                row.trend ? rate(row.trend.latest.rate) : "—"
              }}</strong>
              <span
                class="ex-change"
                :data-trend="direction(row.trend?.change ?? 0)"
                >{{
                  row.trend?.change == null
                    ? ""
                    : formatChange(row.trend.change)
                }}</span
              >
            </button>
            <ExtButton
              icon-only
              variant="ghost"
              icon="close"
              class="ex-item__remove"
              :label="t('tools_new.exchange.unfavorite')"
              @click="toggleFavorite(row.pair)"
            />
          </li>
        </ul>

        <ExtFold
          class="ex-more"
          :open="!rows.length"
          :label="t('tools_new.exchange.other_pair')"
        >
          <div class="ex-row">
            <ExtField :label="t('tools_new.exchange.from')">
              <ExtSelect v-model="from">
                <option v-for="id in currencies" :key="id" :value="id">
                  {{ label(id) }}
                </option>
              </ExtSelect>
            </ExtField>
            <ExtButton
              class="ex-icon-btn"
              icon="swap"
              icon-only
              :label="t('tools_new.exchange.swap')"
              @click="swap"
            />
            <ExtField :label="t('tools_new.exchange.to')">
              <ExtSelect v-model="to">
                <option
                  v-for="id in currencies"
                  :key="id"
                  :value="id"
                  :disabled="id === from"
                >
                  {{ label(id) }}
                </option>
              </ExtSelect>
            </ExtField>
            <ExtButton
              class="ex-icon-btn"
              :disabled="!from || !to || from === to || favorited"
              :label="t('tools_new.exchange.favorite')"
              @click="toggleFavorite([from, to])"
            />
          </div>
        </ExtFold>

        <ExtFold
          v-if="trend"
          class="ex-more"
          :open="docked"
          :label="t('tools_new.exchange.history')"
        >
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
        </ExtFold>
        <p v-if="newestHour" class="ex-muted">
          {{ t("tools_new.exchange.as_of", [league, date(newestHour)]) }}
          <template v-if="updatedAt">
            · {{ t("tools_new.exchange.updated", [time(updatedAt)]) }}
          </template>
        </p>
      </div>
    </div>
    <p v-else-if="!busy && !error">
      {{ t("tools_new.exchange.no_data", [league]) }}
    </p>
  </ToolPanel>
</template>

<script setup lang="ts">
import { computed, inject, onMounted, ref, watch } from "vue";
import { DOCKED_KEY } from "../dock/dock-store";
import { useToolStorage } from "../../adapters/host/tool-storage";
import { AppConfig } from "@/web/Config";
import { loadExchangeHour } from "../../adapters/host/public-market";
import { itemIcon, localItemName } from "../../adapters/ee2-data/crafting-text";
import {
  buildTrendChart,
  pairTrend,
  trendPoints,
  type ExchangeHour,
} from "../../core/tools/public-market";
import { formatNumber, intlLocale, useExtI18n } from "../i18n";
import ToolPanel from "./ToolPanel.vue";
import {
  ExtButton,
  ExtEmptyState,
  ExtField,
  ExtFold,
  ExtIcon,
  ExtInput,
  ExtSelect,
} from "../components";

/** Na aba sobra altura: o histórico já vem aberto. */
const docked = inject(DOCKED_KEY, ref(false));
const { t, locale } = useExtI18n();
const league = computed(() => AppConfig().leagueId ?? "");
const hours = ref<ExchangeHour[]>([]);
const busy = ref(false);
const error = ref("");
const updatedAt = ref(0);
const from = ref("");
const to = ref("");
const amount = ref<number | string>(1);
const favorites = useToolStorage<[string, string][] | null>(
  "exchange-favorites",
  [],
);
const markets = computed(() =>
  hours.value.flatMap((h) =>
    h.markets.filter((m) => m.league === league.value),
  ),
);
const currencies = computed(() =>
  [...new Set(markets.value.flatMap((m) => m.market_pair))].sort((a, b) =>
    label(a).localeCompare(label(b)),
  ),
);
type Pair = [from: string, to: string];
const trendOf = ([a, b]: Pair) => pairTrend(hours.value, league.value, a, b);
const CHART_W = 560;
const CHART_H = 220;
const CHART_PAD_LEFT = 62;
const CHART_PAD_RIGHT = 20;
const trend = computed(() => trendOf([from.value, to.value]));
const chart = computed(() =>
  trend.value
    ? buildTrendChart(trend.value, {
        width: CHART_W,
        height: CHART_H,
        padLeft: CHART_PAD_LEFT,
        padRight: CHART_PAD_RIGHT,
        padTop: 14,
        padBottom: 28,
      })
    : null,
);
const newestHour = computed(() => hours.value[0]?.hour);
/** Campo vazio ou inválido conta como uma unidade, para a taxa não sumir. */
const units = computed(() =>
  typeof amount.value === "number" && amount.value >= 0 ? amount.value : 1,
);
const samePair = (a: Pair, b: Pair) => a[0] === b[0] && a[1] === b[1];
const rows = computed(() =>
  (favorites.value ?? []).map((pair) => {
    const pairNow = trendOf(pair);
    return {
      key: pair.join(":"),
      pair,
      trend: pairNow,
      points: pairNow ? trendPoints(pairNow, 60, 20) : "",
      active: samePair(pair, [from.value, to.value]),
    };
  }),
);
const favorited = computed(() => rows.value.some((row) => row.active));

const currencyNames: Record<string, string> = {
  CurrencyAddModToRare: "Exalted Orb",
  CurrencyRerollRare: "Chaos Orb",
  CurrencyModValues: "Divine Orb",
  CurrencyAddModToMagic: "Orb of Augmentation",
  CurrencyUpgradeToMagic: "Orb of Transmutation",
  CurrencyUpgradeMagicToRare: "Regal Orb",
  CurrencyUpgradeToRare: "Orb of Alchemy",
  CurrencyRemoveMod: "Orb of Annulment",
  CurrencyCorrupt: "Vaal Orb",
};

function label(id: string) {
  const name = id.split("/").pop() ?? id;
  return currencyNames[name]
    ? localItemName(currencyNames[name])
    : name.replace(/([a-z])([A-Z])/g, "$1 $2");
}

function icon(id: string) {
  const name = currencyNames[id.split("/").pop() ?? id];
  return name ? itemIcon(name) : undefined;
}

function swap() {
  [from.value, to.value] = [to.value, from.value];
}

/** Abaixo de 1 a taxa precisa dos algarismos que contam: 0,00334, e não "0". */
function rate(value: number) {
  return value > 0 && value < 1
    ? new Intl.NumberFormat(intlLocale(locale.value), {
        maximumSignificantDigits: 3,
      }).format(value)
    : formatNumber(value, locale.value);
}

const FLAT = 0.0005;
const direction = (value: number) =>
  value > FLAT ? "up" : value < -FLAT ? "down" : "flat";

function formatChange(value: number) {
  const pct = formatNumber(Math.abs(value) * 100, locale.value);
  return `${{ up: "+", down: "-", flat: "" }[direction(value)]}${pct}%`;
}

function time(ms: number) {
  return new Intl.DateTimeFormat(intlLocale(locale.value), {
    timeStyle: "short",
  }).format(ms);
}

function date(hour: number) {
  return new Intl.DateTimeFormat(intlLocale(locale.value), {
    dateStyle: "short",
    timeStyle: "short",
  }).format(hour * 1000);
}

function shortTime(hour: number) {
  return new Intl.DateTimeFormat(intlLocale(locale.value), {
    timeStyle: "short",
  }).format(hour * 1000);
}

function toggleFavorite(pair: Pair) {
  const list = favorites.value ?? [];
  const others = list.filter((saved) => !samePair(saved, pair));
  favorites.value =
    others.length < list.length ? others : [...list.slice(-11), pair];
}

watch(currencies, (available) => {
  if (available.includes(from.value) && available.includes(to.value)) return;
  // Abre no primeiro favorito que tem negociação nesta liga.
  const favorite = rows.value.find((row) => row.trend)?.pair;
  if (favorite) {
    [from.value, to.value] = favorite;
    return;
  }
  const first =
    markets.value.find((m) =>
      m.market_pair.every((id) =>
        /\bCurrency(?:ModValues|AddModToRare)$/.test(id),
      ),
    ) ?? markets.value[0];
  if (first) [from.value, to.value] = first.market_pair;
});

async function refresh() {
  if (busy.value) return;
  busy.value = true;
  error.value = "";
  const currentHour = Math.floor(Date.now() / 3_600_000) * 3600;
  const loaded: ExchangeHour[] = [];
  let failure: unknown;
  for (let offset = 1; offset <= 6; offset++) {
    try {
      loaded.push(await loadExchangeHour(currentHour - offset * 3600));
      hours.value = [...loaded];
    } catch (e) {
      failure = e;
      if (!loaded.length) break;
    }
  }
  if (failure) error.value = String(failure);
  if (loaded.length) updatedAt.value = Date.now();
  busy.value = false;
}

onMounted(refresh);
</script>

<style scoped>
.ex-muted {
  color: var(--ext-muted);
  font-size: 0.8rem;
}
.ex-icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 2rem;
  height: 2rem;
  padding: 0 var(--ext-space-2);
}
.ex-row {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: var(--ext-space-2);
}
.ex-row > :deep(label),
.ex-row > :deep(div) {
  flex: 1 1 8rem;
  min-width: 0;
}
.ex-main {
  display: grid;
  gap: var(--ext-space-1);
}
.ex-main__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--ext-space-2);
}
.ex-big {
  color: var(--ext-gold);
  font: 1.25rem var(--ext-font-display);
}
.ex-amount {
  width: 4.5rem;
  margin-inline-end: var(--ext-space-1);
  vertical-align: middle;
}
.ex-change {
  color: var(--ext-muted);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.ex-change small {
  color: var(--ext-muted);
  font-weight: normal;
}
.ex-change[data-trend="up"] {
  color: var(--ext-verdict-run);
}
.ex-change[data-trend="down"] {
  color: var(--ext-verdict-skip);
}
.ex-chart-box {
  display: grid;
  gap: var(--ext-space-1);
}
.ex-chart {
  display: block;
  width: 100%;
  height: auto;
  max-height: 16rem;
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ex-chart__grid line {
  stroke: var(--ext-line);
  stroke-dasharray: 3 3;
  stroke-width: 1;
}
.ex-chart__axes text {
  fill: var(--ext-muted);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}
.ex-chart polyline {
  fill: none;
  stroke: var(--ext-gold);
  stroke-width: 2;
  stroke-linejoin: round;
  stroke-linecap: round;
}
.ex-chart__dot {
  fill: var(--ext-gold);
  stroke: var(--ext-bg);
  stroke-width: 1.5;
}
.ex-cols,
.ex-side {
  display: grid;
  align-content: start;
  gap: var(--ext-space-3);
  min-width: 0;
}
/* Com espaço, a lista fica à esquerda e o gráfico tem altura estável à direita. */
@container (min-width: 64rem) {
  .ex-cols {
    flex: 1;
    grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
    align-content: start;
    gap: var(--ext-space-4);
  }
  .ex-side {
    grid-row: 1;
  }
  .ex-main {
    grid-column: 2;
    align-content: start;
  }
}
.ex-item__spark polyline {
  fill: none;
  stroke: var(--ext-gold);
  stroke-width: 1.5;
  stroke-linejoin: round;
  vector-effect: non-scaling-stroke;
}
.ex-list {
  display: grid;
  gap: var(--ext-space-1);
  margin: 0;
  padding: 0;
  list-style: none;
}
.ex-item {
  display: flex;
  align-items: center;
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ex-item:hover {
  background: var(--ext-panel-raised);
}
.ex-item--active {
  border-color: var(--ext-gold);
  background: var(--ext-panel-raised);
}
.ex-item__pick {
  display: grid;
  flex: 1;
  grid-template-columns: minmax(0, 1fr) 4rem 5rem 4.5rem;
  align-items: center;
  gap: var(--ext-space-3);
  min-width: 0;
  padding: var(--ext-space-2);
  color: var(--ext-ink);
  text-align: start;
}
.ex-item__pair {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
  min-width: 0;
}
.ex-item__pair img {
  flex: none;
  width: 1.75rem;
  height: 1.75rem;
  object-fit: contain;
}
.ex-item__pair i {
  flex: none;
  color: var(--ext-muted);
  font-size: var(--ext-text-xs);
}
.ex-item__name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ex-item__spark {
  width: 100%;
  height: 1.25rem;
}
.ex-item__rate,
.ex-item__pick .ex-change {
  font-variant-numeric: tabular-nums;
  text-align: end;
}
.ex-item__rate {
  color: var(--ext-gold);
}
.ex-item:not(:hover, :focus-within) .ex-item__remove {
  opacity: 0;
}
.ex-more .ex-row {
  margin-top: var(--ext-space-2);
}
</style>
