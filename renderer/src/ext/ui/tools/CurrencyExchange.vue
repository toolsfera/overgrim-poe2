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
                @click="pick(row.pair)"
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
                @click="toggleFavorite(row.pair)"
              />
            </div>
          </div>
        </div>
        <div class="ext-pick-group">
          <h3>{{ t("tools_new.exchange.other_pair") }}</h3>
          <AppField :label="t('tools_new.exchange.from')">
            <AppSelect v-model="from">
              <option v-for="id in currencies" :key="id" :value="id">
                {{ label(id) }}
              </option>
            </AppSelect>
          </AppField>
          <AppField :label="t('tools_new.exchange.to')">
            <AppSelect v-model="to">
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
              @click="swap"
            />
            <AppButton
              v-if="!favorited"
              icon="star"
              :disabled="!from || !to || from === to"
              :label="t('tools_new.exchange.favorite')"
              @click="toggleFavorite([from, to])"
            />
          </div>
        </div>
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
          <div v-if="chart" ref="box" class="ex-chart-box">
            <svg
              class="ex-chart"
              :viewBox="`0 0 ${chartW} ${CHART_H}`"
              role="img"
              :aria-label="t('tools_new.exchange.trend')"
            >
              <g class="ex-chart__grid">
                <line
                  v-for="tick in chart.yTicks"
                  :key="`g-${tick.y}`"
                  :x1="CHART_PAD_LEFT"
                  :x2="chartW - CHART_PAD_RIGHT"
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
                  seg
                    .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
                    .join(' ')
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
import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  useTemplateRef,
  watch,
} from "vue";
import { useToolStorage } from "../../adapters/host/tool-storage";
import { AppConfig } from "../../adapters/ee2/config";
import { loadExchangeHour } from "../../adapters/host/public-market";
import { itemIcon, localItemName } from "../../adapters/ee2-data/crafting-text";
import {
  buildTrendChart,
  pairTrend,
  type ExchangeHour,
} from "../../core/tools/public-market";
import { formatNumber, intlLocale, useExtI18n } from "../i18n";
import AppView from "../layouts/AppView.vue";
import {
  AppButton,
  AppEmptyState,
  AppKeyValueList,
  AppField,
  AppIcon,
  AppInput,
  AppSelectableRow,
  AppMasterDetail,
  AppSelect,
} from "../components";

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
/** O gráfico é desenhado na largura que tem: esticado, a letra e a linha engrossariam. */
const chartW = ref(560);
const box = useTemplateRef("box");
const observer = new ResizeObserver(([entry]) => {
  if (entry.contentRect.width) chartW.value = entry.contentRect.width;
});
watch(box, (el) => {
  observer.disconnect();
  if (el) observer.observe(el);
});
onBeforeUnmount(() => observer.disconnect());
const CHART_H = 240;
const CHART_PAD_LEFT = 62;
const CHART_PAD_RIGHT = 20;
const trend = computed(() => trendOf([from.value, to.value]));
const chart = computed(() =>
  trend.value
    ? buildTrendChart(trend.value, {
        width: chartW.value,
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
      active: samePair(pair, [from.value, to.value]),
    };
  }),
);
const summary = computed(() => {
  if (!trend.value) return [];
  const rates = trend.value.quotes.map((quote) => quote.rate);
  const fact = (key: string, value: string) => ({
    label: t(`tools_new.exchange.${key}`),
    value,
  });
  return [
    fact("now", rate(trend.value.latest.rate)),
    fact("highest", rate(Math.max(...rates))),
    fact("lowest", rate(Math.min(...rates))),
    ...(trend.value.change === null
      ? []
      : [fact("change", formatChange(trend.value.change))]),
  ];
});
const layout = useTemplateRef("layout");
function pick(pair: Pair) {
  [from.value, to.value] = pair;
  return layout.value?.reveal();
}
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
.ex {
  --ext-list: clamp(16rem, 28cqi, 20rem);
}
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
  gap: var(--ext-space-2);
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
.ex-change {
  color: var(--ext-muted);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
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
