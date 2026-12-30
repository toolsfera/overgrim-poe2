<template>
  <Widget :config="config" move-handles="corners">
    <AppWindowFrame>
      <AppView
        class="map-session"
        art="map-session"
        :title="t('map_session.name')"
      >
        <template #heading>
          <span v-if="session" class="map-session__status">
            <span
              class="map-session__dot"
              :data-recording="!!session.segment"
              aria-hidden="true"
            ></span>
            {{
              t(session.segment ? "map_session.active" : "map_session.paused")
            }}
          </span>
        </template>

        <AppNextActionBanner
          v-if="!session"
          :image="widgetImage('timer')"
          :eyebrow="t('empty_state.map_session_headline')"
          :title="t('map_session.start_now')"
        >
          <p>{{ t("map_session.empty") }}</p>
        </AppNextActionBanner>

        <div v-else-if="totals" class="map-session__live">
          <SessionTimePanel
            v-model:manual-map="manualMap"
            v-model:manual-open="manualOpen"
            :session="session"
            :totals="totals"
            :in-maps-pct="inMapsPct"
            :current-map="currentMap"
            :map-label="mapLabel"
            :visit-time="visitTime"
            :number="number"
            @mark="markMapOutcome"
            @start-manual="startManual"
          />
          <SessionLootPanel
            v-model:amount="amount"
            :session="session"
            :totals="totals"
            :net-per-hour="netPerHour"
            :valid-amount="validAmount"
            :visits="visits"
            :current-map="currentMap"
            :map-label="mapLabel"
            :visit-time="visitTime"
            :number="number"
            @mark="markMapOutcome"
            @add-value="addValue"
          />
        </div>

        <!-- Durante a sessão, a janela solta fica sobre o jogo: o resumo espera um clique. -->
        <LogOff gain="session" />
        <AppCollapsible
          v-if="session && mapSessions.history.length"
          class="map-session__details"
          :open="docked"
          :label="
            t('map_session.session_history', [mapSessions.history.length])
          "
        >
          <SessionOverview :history="mapSessions.history" />
        </AppCollapsible>
        <SessionOverview
          v-else-if="mapSessions.history.length"
          :history="mapSessions.history"
        />
        <SessionIntro v-else-if="!session" />

        <!-- Só controles, na mesma linha com e sem sessão. -->
        <template #footer>
          <template v-if="session">
            <span class="map-session__status">{{
              t(`map_session.${session.currency}`)
            }}</span>
            <span class="map-session__tools">
              <AppButton
                :variant="session.segment ? 'default' : 'primary'"
                :icon="session.segment ? 'pause' : 'play'"
                :label="
                  t(
                    session.segment
                      ? 'map_session.pause'
                      : 'map_session.resume',
                  )
                "
                @click="
                  session.segment ? pauseMapSession() : resumeMapSession()
                "
              />
              <AppButton
                icon="flag"
                :label="t('map_session.finish')"
                @click="finishMapSession"
              />
            </span>
          </template>
          <template v-else>
            <AppSelect
              v-model="currency"
              :title="t('map_session.currency')"
              :aria-label="t('map_session.currency')"
            >
              <option value="exalted">{{ t("map_session.exalted") }}</option>
              <option value="divine">{{ t("map_session.divine") }}</option>
            </AppSelect>
            <AppButton
              class="map-session__tools"
              variant="cta"
              icon="play"
              :label="t('map_session.start')"
              @click="start"
            />
          </template>
        </template>
      </AppView>
    </AppWindowFrame>
  </Widget>
</template>

<script lang="ts">
import type { WidgetSpec } from "../../adapters/ee2/overlay";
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
import { computed, inject } from "vue";
import type {
  Anchor,
  Widget as WidgetConfig,
  WidgetManager,
} from "../../adapters/ee2/overlay";
import Widget from "../../adapters/ee2/WidgetFrame";
import { useExtI18n } from "../i18n";
import { isWidgetDocked } from "../dock/dock-store";
import { widgetImage } from "../dock/widget-icons";
import LogOff from "../missing/LogOff.vue";
import SessionIntro from "./SessionIntro.vue";
import SessionLootPanel from "./widget-map-session/SessionLootPanel.vue";
import SessionOverview from "./SessionOverview.vue";
import SessionTimePanel from "./widget-map-session/SessionTimePanel.vue";
import { useMapNames } from "./map-names";
import {
  finishMapSession,
  mapSessions,
  markMapOutcome,
  pauseMapSession,
  resumeMapSession,
} from "./map-session-store";
import { useSessionView } from "./widget-map-session/use-session-view";
import {
  AppButton,
  AppCollapsible,
  AppWindowFrame,
  AppNextActionBanner,
  AppSelect,
  AppView,
} from "../components";

const props = defineProps<{ config: WidgetConfig & { anchor: Anchor } }>();
const wm = inject<WidgetManager>("wm")!;

if (props.config.wmFlags[0] === "uninitialized") {
  props.config.anchor = { pos: "tr", x: 98, y: 10 };
  props.config.wmFlags = [];
  wm.show(props.config.wmId);
}

const docked = computed(() => isWidgetDocked(props.config));
const { t } = useExtI18n();
const mapLabel = useMapNames();
const {
  session,
  currentMap,
  visits,
  totals,
  inMapsPct,
  netPerHour,
  visitTime,
  number,
  currency,
  manualMap,
  manualOpen,
  amount,
  validAmount,
  start,
  startManual,
  addValue,
} = useSessionView();
</script>

<style src="./widget-map-session/session-live.css" scoped></style>
<style scoped>
.map-session {
  width: min(29rem, 92vw);
  max-height: 82vh;
  overflow-y: auto;
  border: var(--ext-frame);
}
.map-session__status {
  color: var(--ext-muted);
}
.map-session__tools {
  margin-inline-start: auto;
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
/* No painel, o tempo de um lado e o dinheiro do outro; solta sobre o jogo, um embaixo do outro. */
.map-session__live {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 24rem), 1fr));
  gap: var(--ext-space-3);
}
/* O título do resumo repetiria o da linha que abre. */
.map-session__details :deep(h3) {
  display: none;
}
</style>
