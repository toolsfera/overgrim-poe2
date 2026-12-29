<template>
  <ToolPanel :title="t('endgame.title')" banner="map-session">
    <template v-if="data && !error" #toolbar>
      <ExtTabs
        v-model="state.tab"
        nav
        :tabs="tabs"
        :label="t('endgame.title')"
      />
    </template>
    <template #notice><GameDataStale /></template>
    <ExtNote
      v-if="error"
      tone="bad"
      :text="t('reference.load_error', [error])"
    />
    <template v-else-if="data">
      <EndgameObjectives
        v-if="state.tab === 'objectives'"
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
      <EndgameTips v-else :tips="data.tips" :one-try="data.oneTry" />
      <ExtNote :text="t('endgame.reviewed', [data.patch])" />
    </template>
    <ExtNote v-else :text="t('reference.loading')" />
  </ToolPanel>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { loadEndgame } from "../../adapters/ext-data/load-crafting-data";
import { objectiveState } from "../../core/endgame/progress";
import type { IconName } from "../icons/icons";
import { ExtNote, ExtTabs } from "../components";
import { useOpenWidget } from "../composables/use-open-widget";
import { useExtI18n } from "../i18n";
import { campaignLive } from "../reference/campaign-live";
import GameDataStale from "../game-data/GameDataStale.vue";
import ToolPanel from "../tools/ToolPanel.vue";
import EndgameAscendancy from "./EndgameAscendancy.vue";
import EndgameBosses from "./EndgameBosses.vue";
import {
  ENDGAME_TABS,
  endgameMarks,
  endgameState as state,
  type EndgameTab,
} from "./endgame-store";
import EndgameObjectives from "./EndgameObjectives.vue";
import EndgameTips from "./EndgameTips.vue";
import { useLoaded } from "./use-endgame-data";

const { t } = useExtI18n();
const openWidget = useOpenWidget();
const { data, error } = useLoaded(loadEndgame);
const char = computed(() => campaignLive.charName);
const marks = computed(() => endgameMarks(char.value));

const ICONS: Record<EndgameTab, IconName> = {
  objectives: "list",
  bosses: "boss",
  ascendancy: "crown",
  tips: "map",
};
const open = computed(
  () =>
    data.value?.objectives.filter(
      (o) => objectiveState(o, marks.value) !== "done",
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
