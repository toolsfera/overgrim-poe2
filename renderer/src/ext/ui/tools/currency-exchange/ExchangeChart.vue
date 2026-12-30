<template>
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
        v-for="(seg, segmentIndex) in chart.segments"
        :key="`s-${segmentIndex}`"
        :points="
          seg
            .map((point) => `${point.x.toFixed(1)},${point.y.toFixed(1)}`)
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
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useTemplateRef, watch } from "vue";
import {
  buildTrendChart,
  type PairTrend,
} from "../../../core/tools/public-market";
import { formatNumber, useExtI18n } from "../../i18n";
import { useExchangeFormat } from "./use-exchange-format";

const props = defineProps<{
  trend: PairTrend;
  /** A moeda de origem, para o volume na dica de cada ponto. */
  from: string;
}>();

const { t, locale } = useExtI18n();
const { label, rate, date, shortTime } = useExchangeFormat();

/** O gráfico é desenhado na largura que tem: esticado, a letra e a linha engrossariam. */
const chartW = ref(560);
const box = useTemplateRef("box");
const observer = new ResizeObserver(([entry]) => {
  if (entry.contentRect.width) {
    chartW.value = entry.contentRect.width;
  }
});
watch(box, (el) => {
  observer.disconnect();

  if (el) {
    observer.observe(el);
  }
});
onBeforeUnmount(() => observer.disconnect());
const CHART_H = 240;
const CHART_PAD_LEFT = 62;
const CHART_PAD_RIGHT = 20;
const chart = computed(() =>
  buildTrendChart(props.trend, {
    width: chartW.value,
    height: CHART_H,
    padLeft: CHART_PAD_LEFT,
    padRight: CHART_PAD_RIGHT,
    padTop: 14,
    padBottom: 28,
  }),
);
</script>

<style scoped src="./exchange-shared.css"></style>

<style scoped>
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
</style>
