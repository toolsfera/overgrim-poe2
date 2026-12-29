<template>
  <ToolPanel :title="t('stash_guide.title')" banner="game-search">
    <template v-if="data && !error" #toolbar>
      <ExtTabs
        v-model="state.tab"
        nav
        :tabs="tabs"
        :label="t('stash_guide.title')"
      />
    </template>
    <template v-if="openWidget" #actions>
      <ExtButton
        icon="filter"
        :label="t('stash_guide.open_search')"
        @click="openWidget('ext-game-search')"
      />
    </template>
    <ExtNote
      v-if="error"
      tone="bad"
      :text="t('reference.load_error', [error])"
    />
    <template v-else-if="data">
      <StashBuy v-if="state.tab === 'buy'" :data="data" />
      <StashLayouts v-else-if="state.tab === 'layouts'" :data="data" />
      <section v-else class="ext-stashg-affinity">
        <p>{{ t("stash_guide.affinity_intro") }}</p>
        <StepList :steps="data.affinity" />
        <ul>
          <li v-for="note in data.affinityNotes" :key="note.en">
            <ExtIcon name="info" /><RichText :text="note" />
          </li>
        </ul>
      </section>
      <ExtNote
        v-if="state.tab !== 'affinity'"
        :text="t('stash_guide.reviewed', [reviewedAt])"
      />
    </template>
    <ExtNote v-else :text="t('reference.loading')" />
  </ToolPanel>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { loadStash } from "../../adapters/ext-data/load-crafting-data";
import { ExtButton, ExtIcon, ExtNote, ExtTabs } from "../components";
import { useOpenWidget } from "../composables/use-open-widget";
import RichText from "../endgame/RichText.vue";
import StepList from "../endgame/StepList.vue";
import { useLoaded } from "../endgame/use-endgame-data";
import { useExtI18n } from "../i18n";
import ToolPanel from "../tools/ToolPanel.vue";
import { STASH_GUIDE_TABS, stashGuide as state } from "./stash-guide-store";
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

<style scoped>
.ext-stashg-affinity {
  display: grid;
  gap: var(--ext-space-4);
  max-width: 66ch;
}
.ext-stashg-affinity :is(p, ul) {
  margin: 0;
  padding: 0;
  line-height: 1.5;
  list-style: none;
}
.ext-stashg-affinity ul {
  display: grid;
  gap: var(--ext-space-2);
}
.ext-stashg-affinity li {
  display: grid;
  grid-template-columns: 1.5rem 1fr;
  gap: var(--ext-space-3);
}
.ext-stashg-affinity li > .ext-icon {
  justify-self: center;
  margin-top: 0.25em;
  color: var(--ext-muted);
}
</style>
