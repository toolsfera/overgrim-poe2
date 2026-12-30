<template>
  <AppView :title="t('endgame.title')" art="map-session" sized>
    <template v-if="data && !error" #toolbar>
      <AppTabs
        v-model="state.tab"
        nav
        :tabs="tabs"
        :label="t('endgame.title')"
      />
    </template>
    <template #notice>
      <GameDataStale />
    </template>
    <AppCallout
      v-if="error"
      tone="bad"
      :text="t('reference.load_error', [error])"
    />
    <template v-else-if="data">
      <EndgameStart
        v-if="state.tab === 'start' && guide"
        :guide="guide"
        :marks="marks"
        :char="char"
      />
      <EndgameAtlas
        v-else-if="state.tab === 'atlas' && guide && tree"
        :guide="guide.atlas"
        :tree="tree"
        :mechanics="mechanics?.mechanics ?? []"
        :marks="marks"
        :char="char"
      />
      <EndgameObjectives
        v-else-if="state.tab === 'objectives'"
        :objectives="data.objectives"
        :marks="marks"
        :char="char"
        :can-open-mechanic="Boolean(openWidget)"
        @boss="openBoss"
        @mechanic="openMechanic"
      />
      <EndgameBosses
        v-else-if="state.tab === 'bosses'"
        :bosses="data.bosses"
        :marks="marks"
        :char="char"
        :can-open-mechanic="Boolean(openWidget)"
        @mechanic="openMechanic"
      />
      <EndgameAscendancy
        v-else-if="state.tab === 'ascendancy'"
        :trials="data.trials"
      />
      <EndgameTips
        v-else-if="state.tab === 'tips'"
        :tips="data.tips"
        :one-try="data.oneTry"
      />
      <AppCallout :text="t('endgame.reviewed', [data.patch])" />
    </template>
    <AppCallout v-else :text="t('reference.loading')" />
  </AppView>
</template>

<script setup lang="ts">
import { computed } from "vue";
import {
  loadAtlasTree,
  loadEndgame,
  loadEndgameGuide,
  loadMechanics,
} from "../../adapters/ext-data/load-crafting-data";
import { objectiveState } from "../../core/endgame/progress";
import type { IconName } from "../icons/icons";
import { AppCallout, AppTabs } from "../components";
import { useOpenWidget } from "../composables/use-open-widget";
import { useExtI18n } from "../i18n";
import { campaignLive } from "../reference/campaign-live";
import GameDataStale from "../game-data/GameDataStale.vue";
import AppView from "../layouts/AppView.vue";
import EndgameAscendancy from "./EndgameAscendancy.vue";
import EndgameAtlas from "./EndgameAtlas.vue";
import EndgameBosses from "./EndgameBosses.vue";
import {
  ENDGAME_TABS,
  endgameMarks,
  endgameState as state,
  type EndgameTab,
} from "./endgame-store";
import EndgameObjectives from "./EndgameObjectives.vue";
import EndgameStart from "./EndgameStart.vue";
import EndgameTips from "./EndgameTips.vue";
import { useLoaded } from "./use-endgame-data";

const { t } = useExtI18n();
const openWidget = useOpenWidget();
const { data, error } = useLoaded(loadEndgame);
const { data: guide } = useLoaded(loadEndgameGuide);
const { data: tree } = useLoaded(loadAtlasTree);
const { data: mechanics } = useLoaded(loadMechanics);
const char = computed(() => campaignLive.charName);
const marks = computed(() => endgameMarks(char.value));

const ICONS: Record<EndgameTab, IconName> = {
  start: "flag",
  objectives: "list",
  atlas: "star",
  bosses: "boss",
  ascendancy: "crown",
  tips: "map",
};
const open = computed(
  () =>
    data.value?.objectives.filter(
      (objective) => objectiveState(objective, marks.value) !== "done",
    ).length,
);
const tabs = computed(() =>
  ENDGAME_TABS.map((value) => ({
    value,
    label: t(`endgame.tabs.${value}`),
    icon: ICONS[value],
    count: value === "objectives" ? open.value : undefined,
  })),
);

function openBoss(id: string) {
  state.boss = id;
  state.tab = "bosses";
}

function openMechanic(id: string) {
  state.mechanic = id;
  openWidget?.("ext-league-mechanics");
}
</script>
