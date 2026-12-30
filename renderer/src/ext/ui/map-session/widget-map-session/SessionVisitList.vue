<template>
  <div class="map-session__maps">
    <span class="map-session__label">{{
      t("map_session.visits", [visits.length])
    }}</span>
    <ul>
      <li v-for="map in visits" :key="map.id">
        <AppIcon
          :name="outcomeIcon(map)"
          :data-outcome="map.outcome"
          :title="t(`map_session.${map.outcome}`)"
          :aria-label="t(`map_session.${map.outcome}`)"
          role="img"
        />
        <strong>{{ mapLabel(map.area) }}</strong>
        <span class="map-session__spacer"></span>
        <template v-if="map.outcome === 'pending' && map.id !== currentId">
          <AppButton
            small
            icon-only
            variant="ghost"
            icon="check"
            :label="t('map_session.complete_map')"
            @click="emit('mark', map.id, 'completed')"
          />
          <AppButton
            small
            icon-only
            variant="ghost"
            icon="close"
            :label="t('map_session.fail_map')"
            @click="emit('mark', map.id, 'failed')"
          />
        </template>
        <small>{{ duration(visitTime(map)) }}</small>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import type { MapOutcome, MapVisit } from "../../../core/reference/map-session";
import type { IconName } from "../../icons/icons";
import { useExtI18n } from "../../i18n";
import { duration } from "./use-session-view";
import { AppButton, AppIcon } from "../../components";

defineProps<{
  /** Do mais novo para o mais antigo. */
  visits: MapVisit[];
  /** O mapa em andamento já tem os botões no cartão dele. */
  currentId: number | undefined;
  mapLabel: (area: string) => string;
  visitTime: (map: MapVisit) => number;
}>();
const emit = defineEmits<{
  mark: [mapId: number, outcome: MapOutcome];
}>();

const { t } = useExtI18n();

function outcomeIcon(map: MapVisit): IconName {
  return map.outcome === "completed"
    ? "check"
    : map.outcome === "failed"
      ? "close"
      : "dot";
}
</script>

<style src="./session-live.css" scoped></style>
<style scoped>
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
  padding: var(--ext-space-1);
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
</style>
