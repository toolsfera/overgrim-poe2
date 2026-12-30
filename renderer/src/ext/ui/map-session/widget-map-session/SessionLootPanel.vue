<template>
  <section class="map-session__part">
    <dl class="map-session__ledger">
      <div>
        <dt>{{ t("map_session.loot") }}</dt>
        <dd>
          <ExtPriceTag :amount="session.loot" :currency="session.currency" />
        </dd>
      </div>
      <div>
        <dt>{{ t("map_session.cost") }}</dt>
        <dd>
          <ExtPriceTag :amount="session.cost" :currency="session.currency" />
        </dd>
      </div>
      <div class="map-session__net" :data-sign="Math.sign(totals.net)">
        <dt>{{ t("map_session.net") }}</dt>
        <dd>
          <ExtPriceTag :amount="totals.net" :currency="session.currency" />
        </dd>
        <small v-if="netPerHour !== null">{{
          t("map_session.net_per_hour", [number(netPerHour)])
        }}</small>
      </div>
    </dl>
    <form class="map-session__entry" @submit.prevent="emit('addValue', 'loot')">
      <AppInput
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
      <AppButton
        :disabled="!validAmount"
        type="submit"
        icon="plus"
        :label="t('map_session.loot')"
      />
      <AppButton
        :disabled="!validAmount"
        @click="emit('addValue', 'cost')"
        icon="minus"
        :label="t('map_session.cost_one')"
      />
    </form>

    <SessionVisitList
      v-if="visits.length"
      :visits="visits"
      :current-id="currentMap?.id"
      :map-label="mapLabel"
      :visit-time="visitTime"
      @mark="(mapId, outcome) => emit('mark', mapId, outcome)"
    />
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
import ExtPriceTag from "../../pricing/PriceTag.vue";
import SessionVisitList from "./SessionVisitList.vue";
import { AppButton, AppInput } from "../../components";

defineProps<{
  session: MapSession;
  totals: ReturnType<typeof sessionTotals>;
  netPerHour: number | null;
  validAmount: boolean;
  visits: MapVisit[];
  currentMap: MapVisit | undefined;
  mapLabel: (area: string) => string;
  visitTime: (map: MapVisit) => number;
  number: (value: number) => string;
}>();
const amount = defineModel<number | string>("amount", { required: true });
const emit = defineEmits<{
  mark: [mapId: number, outcome: MapOutcome];
  addValue: [field: "loot" | "cost"];
}>();

const { t } = useExtI18n();
</script>

<style src="./session-live.css" scoped></style>
<style scoped>
.map-session__ledger {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--ext-space-2);
  margin: 0;
}
.map-session__ledger > div {
  display: grid;
  gap: var(--ext-space-1);
  padding: var(--ext-space-2) var(--ext-space-3);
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
</style>
