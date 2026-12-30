<template>
  <section class="map-session__part">
    <div class="map-session__hero">
      <div class="map-session__clock">
        <span class="map-session__label">{{ t("map_session.elapsed") }}</span>
        <strong>{{ duration(totals.duration) }}</strong>
      </div>
      <dl class="map-session__stats">
        <div :title="t('map_session.completed')">
          <AppIcon name="map" />
          <dt class="sr-only">{{ t("map_session.completed") }}</dt>
          <dd>{{ totals.completed }}</dd>
        </div>
        <div :title="t('map_session.per_hour')">
          <AppIcon name="gauge" />
          <dt class="sr-only">{{ t("map_session.per_hour") }}</dt>
          <dd>{{ number(totals.mapsPerHour) }}/h</dd>
        </div>
        <div :title="t('map_session.deaths')">
          <AppIcon name="chaos" />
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
        <div v-if="currentMap" :key="currentMap.id" class="map-session__card">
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
            <AppButton
              @click="emit('mark', currentMap.id, 'completed')"
              icon="check"
              :label="t('map_session.complete_map')"
            />
            <AppButton
              @click="emit('mark', currentMap.id, 'failed')"
              icon="close"
              :label="t('map_session.fail_map')"
            />
          </div>
        </div>
        <p v-else-if="session.segment" key="idle" class="map-session__idle">
          {{ t("map_session.waiting") }}
        </p>
      </Transition>
      <template v-if="session.segment">
        <AppButton
          v-if="!manualOpen"
          small
          icon-only
          variant="ghost"
          icon="plus"
          class="map-session__manual"
          :label="t('map_session.add_map')"
          @click="manualOpen = true"
        />
        <form
          v-else
          class="map-session__inline"
          @submit.prevent="emit('startManual')"
        >
          <AppInput
            v-model.trim="manualMap"
            maxlength="100"
            :placeholder="t('map_session.map_name')"
            :aria-label="t('map_session.map_name')"
          />
          <AppButton
            :hint="t('map_session.add_map')"
            type="submit"
            icon="play"
            :label="t('map_session.go')"
          />
          <AppButton
            small
            icon-only
            variant="ghost"
            icon="close"
            :label="t('map_session.cancel')"
            @click="manualOpen = false"
          />
        </form>
      </template>
    </div>
  </section>
</template>

<script setup lang="ts">
import type {
  MapOutcome,
  MapSession,
  MapVisit,
  sessionTotals,
} from "../../../core/reference/map-session";
import { useExtI18n } from "../../i18n";
import { duration } from "./use-session-view";
import { AppButton, AppIcon, AppInput } from "../../components";

defineProps<{
  session: MapSession;
  totals: ReturnType<typeof sessionTotals>;
  inMapsPct: number;
  currentMap: MapVisit | undefined;
  mapLabel: (area: string) => string;
  visitTime: (map: MapVisit) => number;
  number: (value: number) => string;
}>();
const manualMap = defineModel<string>("manualMap", { required: true });
const manualOpen = defineModel<boolean>("manualOpen", { required: true });
const emit = defineEmits<{
  mark: [mapId: number, outcome: MapOutcome];
  startManual: [];
}>();

const { t } = useExtI18n();
</script>

<style src="./session-live.css" scoped></style>
<style scoped>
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
  padding: var(--ext-space-3);
  background: var(--ext-panel-raised);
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
