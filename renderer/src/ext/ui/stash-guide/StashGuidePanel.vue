<template>
  <ToolPanel :title="t('stash_guide.title')" banner="game-search">
    <template v-if="data && !error" #toolbar>
      <AppTabs
        v-model="state.tab"
        nav
        :tabs="tabs"
        :label="t('stash_guide.title')"
      />
    </template>
    <template v-if="openWidget" #actions>
      <AppButton
        icon="filter"
        :label="t('stash_guide.open_search')"
        @click="openWidget('ext-game-search')"
      />
    </template>
    <AppCallout
      v-if="error"
      tone="bad"
      :text="t('reference.load_error', [error])"
    />
    <template v-else-if="data">
      <StashBuy v-if="state.tab === 'buy'" :data="data" />
      <StashLayouts v-else-if="state.tab === 'layouts'" :data="data" />
      <StashAffinity v-else :data="data" />
      <AppCallout
        v-if="state.tab !== 'affinity'"
        :text="t('stash_guide.reviewed', [reviewedAt])"
      />
    </template>
    <AppCallout v-else :text="t('reference.loading')" />
  </ToolPanel>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { loadStash } from "../../adapters/ext-data/load-crafting-data";
import { AppButton, AppCallout, AppTabs } from "../components";
import { useOpenWidget } from "../composables/use-open-widget";
import { useLoaded } from "../endgame/use-endgame-data";
import { useExtI18n } from "../i18n";
import ToolPanel from "../tools/ToolPanel.vue";
import { STASH_GUIDE_TABS, stashGuide as state } from "./stash-guide-store";
import StashAffinity from "./StashAffinity.vue";
import StashBuy from "./StashBuy.vue";
import StashLayouts from "./StashLayouts.vue";

const { t, locale } = useExtI18n();
const openWidget = useOpenWidget();
const { data, error } = useLoaded(loadStash);
const tabs = computed(() =>
  STASH_GUIDE_TABS.map((value) => ({
    value,
    label: t(`stash_guide.tabs.${value}`),
  })),
);
const reviewedAt = computed(() =>
  data.value
    ? new Date(`${data.value.reviewedAt}T12:00`).toLocaleDateString(
        locale.value === "pt" ? "pt-BR" : "en-US",
      )
    : "",
);
</script>
