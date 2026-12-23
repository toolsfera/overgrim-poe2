<template>
  <Widget :config="config" move-handles="corners">
    <ExtFrame>
      <section class="ext-theme map-session">
        <header
          class="ext-banner map-session__head"
          style="--ext-banner: var(--ext-banner-map-session)"
        >
          <h2>{{ t("map_session.name") }}</h2>
          <template v-if="session">
            <span class="map-session__status">
              <span
                class="map-session__dot"
                :data-recording="!!session.segment"
                aria-hidden="true"
              ></span>
              {{
                t(session.segment ? "map_session.active" : "map_session.paused")
              }}
            </span>
            <span class="map-session__tools">
              <button
                v-if="session.segment"
                type="button"
                class="map-session__icon"
                :title="t('map_session.pause')"
                :aria-label="t('map_session.pause')"
                @click="pauseMapSession"
              >
                <ExtIcon name="pause" />
              </button>
              <button
                v-else
                type="button"
                class="map-session__icon"
                :title="t('map_session.resume')"
                :aria-label="t('map_session.resume')"
                @click="resumeMapSession"
              >
                <ExtIcon name="play" />
              </button>
              <button
                type="button"
                class="map-session__icon"
                :title="t('map_session.finish')"
                :aria-label="t('map_session.finish')"
                @click="finishMapSession"
              >
                <ExtIcon name="flag" />
              </button>
            </span>
          </template>
        </header>

        <div v-if="!logOn" class="map-session__notice">
          <p>{{ t("map_session.log_off") }}</p>
          <ExtButton @click="enableLog" :label="t('map_session.enable_log')" />
        </div>

        <form
          v-if="!session"
          class="map-session__empty"
          @submit.prevent="start"
        >
          <img :src="widgetImage('ext-map-session')" alt="" />
          <p>{{ t("map_session.empty") }}</p>
          <ExtField
            class="map-session__currency"
            :label="t('map_session.currency')"
          >
            <ExtSelect v-model="currency">
              <option value="exalted">{{ t("map_session.exalted") }}</option>
              <option value="divine">{{ t("map_session.divine") }}</option>
            </ExtSelect>
          </ExtField>
          <ExtButton
            class="map-session__start"
            type="submit"
            variant="primary"
            icon="play"
            :label="t('map_session.start')"
          />
        </form>

        <template v-else-if="totals">
          <div class="map-session__hero">
            <div class="map-session__clock">
              <span class="map-session__label">{{
                t("map_session.elapsed")
              }}</span>
              <strong>{{ duration(totals.duration) }}</strong>
            </div>
            <dl class="map-session__stats">
              <div :title="t('map_session.completed')">
                <ExtIcon name="map" />
                <dt class="sr-only">{{ t("map_session.completed") }}</dt>
                <dd>{{ totals.completed }}</dd>
              </div>
              <div :title="t('map_session.per_hour')">
                <ExtIcon name="gauge" />
                <dt class="sr-only">{{ t("map_session.per_hour") }}</dt>
                <dd>{{ number(totals.mapsPerHour) }}/h</dd>
              </div>
              <div :title="t('map_session.deaths')">
                <ExtIcon name="chaos" />
                <dt class="sr-only">{{ t("map_session.deaths") }}</dt>
                <dd>{{ session.deaths }}</dd>
              </div>
            </dl>
          </div>

          <div class="map-session__split">
            <div
              class="map-session__bar"
              role="img"
              :aria-label="`${t('map_session.in_maps')} ${duration(totals.timeInMaps)}, ${t('map_session.outside')} ${duration(totals.timeOutside)}`"
            >
              <span :style="{ width: `${inMapsPct}%` }"></span>
            </div>
            <div class="map-session__legend">
              <span>
                <i
                  class="map-session__swatch"
                  data-kind="maps"
                  aria-hidden="true"
                ></i>
                {{ t("map_session.in_maps") }}
                <b>{{ duration(totals.timeInMaps) }}</b>
              </span>
              <span>
                <i class="map-session__swatch" aria-hidden="true"></i>
                {{ t("map_session.outside") }}
                <b>{{ duration(totals.timeOutside) }}</b>
              </span>
            </div>
          </div>

          <div class="map-session__stage">
            <Transition name="map-card" mode="out-in">
              <div
                v-if="currentMap"
                :key="currentMap.id"
                class="map-session__card"
              >
                <div class="map-session__card-head">
                  <span class="map-session__label">{{
                    t("map_session.current")
                  }}</span>
                  <strong class="map-session__clock-small">{{
                    duration(visitTime(currentMap))
                  }}</strong>
                </div>
                <div class="map-session__card-name">
                  <strong>{{ mapLabel(currentMap.area) }}</strong>
                  <small v-if="currentMap.level">{{
                    t("map_session.level", [currentMap.level])
                  }}</small>
                </div>
                <div
                  v-if="currentMap.outcome === 'pending'"
                  class="map-session__actions"
                >
                  <ExtButton
                    @click="markMapOutcome(currentMap.id, 'completed')"
                    icon="check"
                    :label="t('map_session.complete_map')"
                  />
                  <ExtButton
                    @click="markMapOutcome(currentMap.id, 'failed')"
                    icon="close"
                    :label="t('map_session.fail_map')"
                  />
                </div>
              </div>
              <p
                v-else-if="session.segment"
                key="idle"
                class="map-session__idle"
              >
                {{ t("map_session.waiting") }}
              </p>
            </Transition>
            <template v-if="session.segment">
              <button
                v-if="!manualOpen"
                type="button"
                class="map-session__icon map-session__manual"
                :title="t('map_session.add_map')"
                :aria-label="t('map_session.add_map')"
                @click="manualOpen = true"
              >
                <ExtIcon name="plus" />
              </button>
              <form
                v-else
                class="map-session__inline"
                @submit.prevent="startManual"
              >
                <ExtInput
                  v-model.trim="manualMap"
                  maxlength="100"
                  :placeholder="t('map_session.map_name')"
                  :aria-label="t('map_session.map_name')"
                />
                <ExtButton
                  :hint="t('map_session.add_map')"
                  type="submit"
                  icon="play"
                  :label="t('map_session.go')"
                />
                <button
                  type="button"
                  class="map-session__icon"
                  :title="t('map_session.cancel')"
                  :aria-label="t('map_session.cancel')"
                  @click="manualOpen = false"
                >
                  <ExtIcon name="close" />
                </button>
              </form>
            </template>
          </div>

          <dl class="map-session__ledger">
            <div>
              <dt>{{ t("map_session.loot") }}</dt>
              <dd>
                <ExtPriceTag
                  :amount="session.loot"
                  :currency="session.currency"
                />
              </dd>
            </div>
            <div>
              <dt>{{ t("map_session.cost") }}</dt>
              <dd>
                <ExtPriceTag
                  :amount="session.cost"
                  :currency="session.currency"
                />
              </dd>
            </div>
            <div class="map-session__net" :data-sign="Math.sign(totals.net)">
              <dt>{{ t("map_session.net") }}</dt>
              <dd>
                <ExtPriceTag
                  :amount="totals.net"
                  :currency="session.currency"
                />
              </dd>
              <small v-if="netPerHour !== null">{{
                t("map_session.net_per_hour", [number(netPerHour)])
              }}</small>
            </div>
          </dl>
          <form class="map-session__entry" @submit.prevent="addValue('loot')">
            <ExtInput
              v-model.number="amount"
              type="number"
              min="0"
              step="any"
              :placeholder="
                t('map_session.amount', [t(`map_session.${session.currency}`)])
              "
              :aria-label="
                t('map_session.amount', [t(`map_session.${session.currency}`)])
              "
            />
            <ExtButton
              :disabled="!validAmount"
              type="submit"
              icon="plus"
              :label="t('map_session.loot')"
            />
            <ExtButton
              :disabled="!validAmount"
              @click="addValue('cost')"
              icon="minus"
              :label="t('map_session.cost_one')"
            />
          </form>

          <div v-if="visits.length" class="map-session__maps">
            <span class="map-session__label">{{
              t("map_session.visits", [visits.length])
            }}</span>
            <ul>
              <li v-for="map in visits" :key="map.id">
                <ExtIcon
                  :name="outcomeIcon(map)"
                  :data-outcome="map.outcome"
                  :title="t(`map_session.${map.outcome}`)"
                  :aria-label="t(`map_session.${map.outcome}`)"
                  role="img"
                />
                <strong>{{ mapLabel(map.area) }}</strong>
                <span class="map-session__spacer"></span>
                <template
                  v-if="map.outcome === 'pending' && map.id !== currentMap?.id"
                >
                  <button
                    type="button"
                    class="map-session__icon"
                    :title="t('map_session.complete_map')"
                    :aria-label="t('map_session.complete_map')"
                    @click="markMapOutcome(map.id, 'completed')"
                  >
                    <ExtIcon name="check" />
                  </button>
                  <button
                    type="button"
                    class="map-session__icon"
                    :title="t('map_session.fail_map')"
                    :aria-label="t('map_session.fail_map')"
                    @click="markMapOutcome(map.id, 'failed')"
                  >
                    <ExtIcon name="close" />
                  </button>
                </template>
                <small>{{ duration(visitTime(map)) }}</small>
              </li>
            </ul>
          </div>
        </template>

        <!-- Durante a sessão, a janela solta fica sobre o jogo: o resumo espera um clique. -->
        <ExtFold
          v-if="session && mapSessions.history.length"
          class="map-session__details"
          :open="docked"
          :label="
            t('map_session.session_history', [mapSessions.history.length])
          "
        >
          <SessionOverview :history="mapSessions.history" />
        </ExtFold>
        <SessionOverview
          v-else-if="mapSessions.history.length"
          :history="mapSessions.history"
        />
        <SessionIntro v-else-if="!session" />
      </section>
    </ExtFrame>
  </Widget>
</template>

<script lang="ts">
import type { IconName } from "../icons/icons";
import type { WidgetSpec } from "@/web/overlay/interfaces";
import { extKey } from "../i18n";

export default {
  widget: {
    type: "ext-map-session",
    instances: "multi",
    trNameKey: extKey("map_session.name"),
  } satisfies WidgetSpec,
};
</script>

<script setup lang="ts">
import { computed, inject, onBeforeUnmount, onMounted, ref } from "vue";
import { AppConfig, pushHostConfig, saveConfig } from "@/web/Config";
import type {
  Anchor,
  Widget as WidgetConfig,
  WidgetManager,
} from "@/web/overlay/interfaces";
import Widget from "@/web/overlay/Widget.vue";
import {
  sessionTotals,
  type MapVisit,
  type SessionCurrency,
} from "../../core/reference/map-session";
import { intlLocale, useExtI18n } from "../i18n";
import ExtPriceTag from "../pricing/PriceTag.vue";
import { isWidgetDocked } from "../dock/dock-store";
import { widgetImage } from "../dock/widget-icons";
import SessionIntro from "./SessionIntro.vue";
import SessionOverview from "./SessionOverview.vue";
import { useMapNames } from "./map-names";
import {
  finishMapSession,
  mapSessions,
  markMapOutcome,
  pauseMapSession,
  recordManualMap,
  recordSessionValue,
  resumeMapSession,
  startMapSession,
} from "./map-session-store";
import {
  ExtButton,
  ExtField,
  ExtFold,
  ExtFrame,
  ExtIcon,
  ExtInput,
  ExtSelect,
} from "../components";

const props = defineProps<{ config: WidgetConfig & { anchor: Anchor } }>();
const wm = inject<WidgetManager>("wm")!;
if (props.config.wmFlags[0] === "uninitialized") {
  props.config.anchor = { pos: "tr", x: 98, y: 10 };
  props.config.wmFlags = [];
  wm.show(props.config.wmId);
}

const docked = computed(() => isWidgetDocked(props.config));
const { t, locale } = useExtI18n();
const mapLabel = useMapNames();
const currency = ref<SessionCurrency>("exalted");
const manualMap = ref("");
const manualOpen = ref(false);
const amount = ref<number | string>("");
const validAmount = computed(
  () =>
    typeof amount.value === "number" &&
    Number.isFinite(amount.value) &&
    amount.value > 0,
);
const logOn = computed(() => AppConfig()?.readClientLog);
const session = computed(() => mapSessions.value.active);
const currentMap = computed(() =>
  session.value?.maps.find((map) => map.id === session.value?.segment?.mapId),
);
const visits = computed(() => [...(session.value?.maps ?? [])].reverse());
const now = ref(Date.now());
const totals = computed(() =>
  session.value ? sessionTotals(session.value, now.value) : null,
);
const inMapsPct = computed(() =>
  totals.value && totals.value.duration > 0
    ? Math.min(100, (totals.value.timeInMaps / totals.value.duration) * 100)
    : 0,
);
const netPerHour = computed(() =>
  totals.value && totals.value.duration >= 60_000
    ? totals.value.net / (totals.value.duration / 3_600_000)
    : null,
);
/** Tempo do mapa, incluindo o trecho em andamento (atualiza a cada segundo). */
function visitTime(map: MapVisit) {
  const seg = session.value?.segment;
  return (
    map.duration +
    (seg && seg.mapId === map.id ? Math.max(0, now.value - seg.since) : 0)
  );
}
function outcomeIcon(map: MapVisit): IconName {
  return map.outcome === "completed"
    ? "check"
    : map.outcome === "failed"
      ? "close"
      : "dot";
}
let timer: ReturnType<typeof setInterval> | undefined;
onMounted(() => {
  timer = setInterval(() => {
    now.value = Date.now();
  }, 1000);
});
onBeforeUnmount(() => clearInterval(timer));

function duration(ms: number) {
  return [
    Math.floor(ms / 3_600_000),
    Math.floor(ms / 60_000) % 60,
    Math.floor(ms / 1000) % 60,
  ]
    .map((part) => String(part).padStart(2, "0"))
    .join(":");
}

const numericFormat = computed(
  () =>
    new Intl.NumberFormat(intlLocale(locale.value), {
      maximumFractionDigits: 2,
    }),
);
const number = (value: number) => numericFormat.value.format(value);

function start() {
  now.value = Date.now();
  startMapSession(currency.value);
}

function enableLog() {
  AppConfig().readClientLog = true;
  saveConfig();
  pushHostConfig();
}

function startManual() {
  recordManualMap(manualMap.value || t("map_session.untitled"));
  manualMap.value = "";
  manualOpen.value = false;
}

function addValue(field: "loot" | "cost") {
  if (!validAmount.value) return;
  recordSessionValue(field, Number(amount.value));
  amount.value = "";
}
</script>

<style scoped>
.map-session {
  display: grid;
  gap: var(--ext-space-3);
  width: min(29rem, 92vw);
  max-height: 82vh;
  overflow-y: auto;
  padding: var(--ext-space-3);
  background: var(--ext-panel-surface);
  border: var(--ext-frame);
}
/* A sobra de altura da aba vai para o último bloco. */
.ext-docked .map-session {
  display: flex;
  flex-direction: column;
}
.map-session h2 {
  color: var(--ext-gold);
  margin-right: auto;
  font: normal var(--ext-text-title) var(--ext-font-display);
}
.map-session__head,
.map-session__status,
.map-session__tools,
.map-session__actions,
.map-session__inline,
.map-session__entry,
.map-session__legend,
.map-session__card-head,
.map-session__maps li,
.map-session__stats div {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
}
.map-session__status {
  color: var(--ext-muted);
}
.map-session__head {
  flex-direction: row;
  flex-wrap: wrap;
  justify-content: space-between;
}
.map-session__dot {
  width: 0.5rem;
  height: 0.5rem;
  border-radius: 50%;
  background: var(--ext-muted);
}
.map-session__dot[data-recording="true"] {
  background: var(--ext-verdict-run);
}
.map-session__icon {
  display: inline-grid;
  place-items: center;
  width: 1.75rem;
  height: 1.75rem;
  color: var(--ext-gold);
  background: var(--ext-panel-raised);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  cursor: pointer;
}
.map-session__icon:hover {
  color: var(--ext-ink);
  border-color: var(--ext-gold);
}
.map-session__notice,
.map-session small,
.map-session dt,
.map-session__label,
.map-session__idle,
.map-session__empty p {
  color: var(--ext-muted);
}
.map-session__empty {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  gap: var(--ext-space-3);
  padding: var(--ext-pad-box);
  border: 1px solid var(--ext-bronze);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
/* No painel sobra lugar: a caixa de começar mostra a pintura da aba inteira. */
.ext-docked .map-session__empty {
  align-content: end;
  min-height: 17rem;
  background:
    linear-gradient(
      to right,
      var(--ext-well) 30%,
      color-mix(in srgb, var(--ext-well) 25%, transparent)
    ),
    var(--ext-banner-map-session) right 30% / auto 135% no-repeat,
    var(--ext-well);
}
.ext-docked .map-session__empty p {
  flex-basis: 100%;
  font-size: 1.25rem;
  color: var(--ext-ink);
}
.ext-docked .map-session__empty img {
  display: none;
}
.map-session__empty img {
  align-self: center;
  width: 4.5rem;
  height: 4.5rem;
  object-fit: contain;
}
.map-session__empty p {
  flex: 1 1 14rem;
  align-self: center;
  margin: 0;
  font-size: 1rem;
}
.map-session__currency {
  flex: 1 1 12rem;
  max-width: 20rem;
}
.map-session__start {
  padding: var(--ext-space-2) var(--ext-space-3);
  font-size: 1.1rem;
}
.map-session .ext-icon {
  margin-right: var(--ext-space-1);
}
.map-session__icon .ext-icon,
.map-session__stats .ext-icon {
  margin-right: 0;
}
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
}
.map-session__hero {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--ext-space-3);
}
.map-session__clock {
  display: grid;
}
.map-session__clock strong {
  color: var(--ext-gold);
  font: 2.4rem/1.1 var(--ext-font-display);
  font-variant-numeric: tabular-nums;
}
.map-session__stats {
  display: grid;
  gap: var(--ext-space-1);
  margin: 0;
}
.map-session__stats .ext-icon {
  width: 1.1rem;
  color: var(--ext-bronze);
  text-align: center;
}
.map-session dd {
  margin: 0;
  font-variant-numeric: tabular-nums;
}
.map-session__bar {
  height: 0.5rem;
  background: var(--ext-line);
  border-radius: var(--ext-radius);
  overflow: hidden;
}
.map-session__bar span {
  display: block;
  height: 100%;
  background: var(--ext-gold);
  transition: width 0.15s;
}
.map-session__split {
  display: grid;
  gap: var(--ext-space-1);
}
.map-session__legend {
  justify-content: space-between;
  color: var(--ext-muted);
  font-variant-numeric: tabular-nums;
}
.map-session__legend b {
  color: var(--ext-ink);
  font-weight: normal;
  margin-left: var(--ext-space-1);
}
.map-session__swatch {
  display: inline-block;
  width: 0.6rem;
  height: 0.6rem;
  margin-right: var(--ext-space-1);
  background: var(--ext-line);
  border-radius: 1px;
}
.map-session__swatch[data-kind="maps"] {
  background: var(--ext-gold);
}
.map-session__stage {
  display: grid;
  gap: var(--ext-space-2);
  justify-items: start;
}
.map-session__stage > * {
  max-width: 100%;
}
.map-session__card {
  display: grid;
  gap: var(--ext-space-2);
  width: 100%;
  padding: var(--ext-pad-row);
  background: var(--ext-panel-raised);
  border: 1px solid var(--ext-bronze);
  border-radius: var(--ext-radius);
}
.map-session__card-head {
  justify-content: space-between;
}
.map-session__clock-small {
  color: var(--ext-gold);
  font-variant-numeric: tabular-nums;
}
.map-session__card-name {
  display: flex;
  align-items: baseline;
  gap: var(--ext-space-2);
  flex-wrap: wrap;
}
.map-session__card-name strong {
  font-size: 1.1rem;
}
.map-session__actions {
  flex-wrap: wrap;
}
.map-session__idle {
  margin: 0;
}
.map-session__inline {
  width: 100%;
}
.map-session__ledger {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--ext-space-2);
  margin: 0;
}
.map-session__ledger > div {
  display: grid;
  gap: 0.1rem;
  padding: var(--ext-space-2);
  background: var(--ext-panel-raised);
  border-radius: var(--ext-radius);
}
.map-session__ledger dd {
  font-size: 1.15rem;
}
.map-session__net[data-sign="1"] dd {
  color: var(--ext-verdict-run);
}
.map-session__net[data-sign="-1"] dd {
  color: var(--ext-verdict-skip);
}
.map-session__maps {
  display: grid;
  gap: var(--ext-space-1);
}
.map-session__maps ul {
  display: grid;
  gap: var(--ext-space-1);
  list-style: none;
  padding: 0;
  margin: 0;
}
.map-session__maps ul {
  max-height: 11rem;
  overflow-y: auto;
}
.map-session__maps li {
  padding: 0.125rem var(--ext-space-1);
}
.map-session__maps li .ext-icon {
  margin-right: 0;
}
.map-session__maps [data-outcome="completed"] {
  color: var(--ext-verdict-run);
}
.map-session__maps [data-outcome="failed"] {
  color: var(--ext-verdict-skip);
}
.map-session__maps [data-outcome="pending"] {
  color: var(--ext-muted);
}
.map-session__spacer {
  flex: 1;
}
.map-session__maps small {
  font-variant-numeric: tabular-nums;
}
/* O título do resumo repetiria o da linha que abre. */
.map-session__details :deep(h3) {
  display: none;
}
.map-session__inline .ext-inputbox {
  flex: 1;
  min-width: 0;
}
.map-card-enter-active,
.map-card-leave-active {
  transition:
    opacity 0.12s,
    transform 0.12s;
}
.map-card-enter-from,
.map-card-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}
@media (prefers-reduced-motion: reduce) {
  .map-card-enter-active,
  .map-card-leave-active,
  .map-session__bar span {
    transition: none;
  }
}
</style>
