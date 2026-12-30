<template>
  <section class="ext-sess">
    <h3>{{ t("map_session.overview") }}</h3>
    <div class="ext-sess__part">
      <ul class="ext-stats">
        <AppStat icon="clock" :label="t('map_session.total_time')">{{
          shortTime(view.duration)
        }}</AppStat>
        <AppStat
          icon="map"
          :label="t('map_session.maps')"
          :note="
            view.completed
              ? t('map_session.maps_done', [view.completed], view.completed)
              : undefined
          "
          >{{ view.maps }}</AppStat
        >
        <AppStat
          icon="clock"
          :label="t('map_session.average')"
          :note="t('map_session.per_hour_short', [number(view.mapsPerHour)])"
          >{{ minutes(view.averageMap) }}</AppStat
        >
        <AppStat
          icon="hourglass"
          :label="t('map_session.in_maps')"
          :hint="t('map_session.in_maps_hint')"
          :ratio="view.inMaps * 100"
          >{{ Math.round(view.inMaps * 100) }}%</AppStat
        >
        <AppStat
          icon="chaos"
          :label="t('map_session.deaths')"
          :note="
            view.maps
              ? t('map_session.per_map', [number(view.deaths / view.maps)])
              : undefined
          "
          >{{ view.deaths }}</AppStat
        >
        <AppStat
          v-for="row in view.money"
          :key="row.currency"
          icon="coins"
          :label="t('map_session.net')"
          :tone="row.net < 0 ? 'bad' : 'ok'"
          :note="t('map_session.net_per_hour', [number(row.perHour)])"
          ><ExtPriceTag :amount="row.net" :currency="row.currency"
        /></AppStat>
      </ul>
      <p v-if="!view.money.length" class="ext-sess__muted">
        {{ t("map_session.no_money") }}
      </p>
    </div>

    <div class="ext-sess__tables">
      <div class="ext-sess__part">
        <h4>{{ t("map_session.session_history", [history.length]) }}</h4>
        <div class="ext-sess__scroll">
          <table class="ext-table">
            <thead>
              <tr>
                <th>{{ t("map_session.date") }}</th>
                <th class="ext-table__num">{{ t("map_session.time") }}</th>
                <th class="ext-table__num">{{ t("map_session.maps") }}</th>
                <th class="ext-table__num">{{ t("map_session.deaths") }}</th>
                <th class="ext-table__num">{{ t("map_session.net") }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="{ session, endedAt } in history" :key="endedAt">
                <td>{{ date(session.startedAt) }}</td>
                <td class="ext-table__num">
                  {{ shortTime(session.duration) }}
                </td>
                <td class="ext-table__num">{{ session.maps.length }}</td>
                <td class="ext-table__num">{{ session.deaths }}</td>
                <td
                  class="ext-table__num"
                  :data-sign="Math.sign(session.loot - session.cost)"
                >
                  <ExtPriceTag
                    v-if="session.loot || session.cost"
                    :amount="session.loot - session.cost"
                    :currency="session.currency"
                  />
                  <span v-else>—</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      <div v-if="view.byMap.length" class="ext-sess__part">
        <h4>{{ t("map_session.by_map") }}</h4>
        <div class="ext-sess__scroll">
          <table class="ext-table">
            <thead>
              <tr>
                <th>{{ t("map_session.map") }}</th>
                <th class="ext-table__num">{{ t("map_session.times") }}</th>
                <th class="ext-table__num">{{ t("map_session.average") }}</th>
                <th class="ext-table__num">{{ t("map_session.deaths") }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in view.byMap" :key="row.area">
                <td>{{ mapName(row.area) }}</td>
                <td class="ext-table__num">{{ row.visits }}</td>
                <td class="ext-table__num">{{ minutes(row.average) }}</td>
                <td class="ext-table__num">{{ row.deaths }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </section>
</template>

<script lang="ts">
export default { name: "ExtSessionOverview" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import type { MapSession } from "../../core/reference/map-session";
import { sessionOverview } from "../../core/reference/session-overview";
import { formatNumber, intlLocale, useExtI18n } from "../i18n";
import { AppStat } from "../components";
import ExtPriceTag from "../pricing/PriceTag.vue";
import { useMapNames } from "./map-names";

/** As sessões encerradas juntas: médias, lucro, cada sessão e cada mapa. */
const props = defineProps<{
  history: readonly { session: MapSession; endedAt: number }[];
}>();
const { t, locale } = useExtI18n();
const mapName = useMapNames();

const view = computed(() =>
  sessionOverview(props.history.map(({ session }) => session)),
);
const number = (value: number) => formatNumber(value, locale.value);

function shortTime(ms: number) {
  const total = Math.round(ms / 60_000);
  const hours = Math.floor(total / 60);
  return hours ? `${hours} h ${total % 60} min` : `${total} min`;
}

function minutes(ms: number) {
  const seconds = Math.round(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

const dateFormat = computed(
  () =>
    new Intl.DateTimeFormat(intlLocale(locale.value), {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    }),
);
const date = (time: number) => dateFormat.value.format(time);
</script>

<style scoped>
.ext-sess {
  container-type: inline-size;
  display: grid;
  gap: var(--ext-space-3);
}
.ext-sess h3,
.ext-sess h4 {
  margin: 0;
  color: var(--ext-gold);
  font-family: var(--ext-font-display);
  font-weight: normal;
}
.ext-sess h3 {
  font-size: 1.0625rem;
}
.ext-sess h4 {
  font-size: 0.9375rem;
}
.ext-sess__part {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--ext-space-3);
  padding: var(--ext-pad-part);
  border-radius: var(--ext-radius);
  background: var(--ext-surface);
}
.ext-sess__muted {
  margin: 0;
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-sess__tables {
  display: grid;
  align-items: start;
  gap: var(--ext-space-3);
}
@container (min-width: 48rem) {
  .ext-sess__tables {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  }
}
.ext-sess__scroll {
  max-height: 16rem;
  overflow-y: auto;
}
.ext-docked .ext-sess__scroll {
  max-height: none;
}
.ext-sess td[data-sign="1"] {
  color: var(--ext-verdict-run);
}
.ext-sess td[data-sign="-1"] {
  color: var(--ext-verdict-skip);
}
</style>
