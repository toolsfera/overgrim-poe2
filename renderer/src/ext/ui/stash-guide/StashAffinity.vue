<template>
  <AppNextActionBanner
    :eyebrow="t('stash_guide.affinity_once')"
    :title="t('stash_guide.affinity_title')"
  >
    <p>{{ t("stash_guide.affinity_intro") }}</p>
    <template #actions>
      <AppButton
        :label="t('stash_guide.see_layouts')"
        @click="state.tab = 'layouts'"
      />
    </template>
  </AppNextActionBanner>
  <AppTopicBand
    :title="t('stash_guide.affinity_how')"
    :note="t('stash_guide.affinity_how_note')"
  >
    <StepList :steps="data.affinity" />
  </AppTopicBand>
  <AppTopicBand
    v-if="start.length"
    :title="t('stash_guide.affinity_start')"
    :note="t('stash_guide.affinity_start_note')"
  >
    <AppKeyValueList :facts="start" />
  </AppTopicBand>
  <AppTopicBand
    v-if="data.affinityNotes.length"
    :title="t('stash_guide.affinity_know')"
  >
    <p
      v-for="note in data.affinityNotes"
      :key="note.en"
      class="ext-stashg-know"
    >
      <RichText :text="note" />
    </p>
  </AppTopicBand>
</template>

<script lang="ts">
export default { name: "ExtStashAffinity" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import type { StashData } from "../../core/reference/stash";
import {
  AppTopicBand,
  AppButton,
  AppKeyValueList,
  AppNextActionBanner,
} from "../components";
import RichText from "../endgame/RichText.vue";
import StepList from "../endgame/StepList.vue";
import { useNames } from "../endgame/use-endgame-data";
import { useExtI18n } from "../i18n";
import { stashGuide as state } from "./stash-guide-store";

/** A afinidade: o que é, como ligar e em que abas começar. */
const props = defineProps<{ data: StashData }>();
const { t } = useExtI18n();
const { say } = useNames();

/** O baú que não custa nada já diz por onde começar. */
const start = computed(() =>
  (props.data.layouts.find((layout) => layout.id === "free")?.tabs ?? []).map(
    (tab, i) => ({
      label: tab.name ? say(tab.name) : String(i + 1),
      value: tab.affinity
        ? say(tab.affinity)
        : `${t("stash_guide.no_affinity")}: ${say(tab.what)}`,
    }),
  ),
);
</script>

<style scoped>
.ext-stashg-know {
  margin: 0;
}
</style>
