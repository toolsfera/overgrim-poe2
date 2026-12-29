<template>
  <ToolPanel :title="t('loot_filter.title')" banner="loot-filter">
    <template #toolbar>
      <ExtTabs v-model="active" nav :tabs="tabItems" />
    </template>
    <p v-if="loading" class="lf-muted" role="status">
      {{ t("loot_filter.loading") }}
    </p>
    <div v-else-if="loadError" class="lf-error" role="alert">
      <p>{{ t("loot_filter.load_error", [loadError]) }}</p>
      <ExtButton @click="loadSource()"
        ><ExtIcon name="refresh" class="lf-icon" />{{
          t("loot_filter.retry")
        }}</ExtButton
      >
    </div>
    <component :is="current" v-else-if="sourceDoc" />

    <!-- Meu filtro tem o próprio botão de salvar; Testar não muda nada. -->
    <template
      v-if="
        sourceDoc &&
        !loading &&
        !loadError &&
        active !== 'home' &&
        active !== 'simulate'
      "
      #footer
    >
      <HighlightSaveBar />
    </template>
  </ToolPanel>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import ToolPanel from "../tools/ToolPanel.vue";
import { useExtI18n } from "../i18n";
import BuildTab from "./BuildTab.vue";
import CustomizeTab from "./CustomizeTab.vue";
import HighlightSaveBar from "./HighlightSaveBar.vue";
import HomeTab from "./HomeTab.vue";
import PersonalHighlightsTab from "./PersonalHighlightsTab.vue";
import SimulateTab from "./SimulateTab.vue";
import { loadError, loading, loadSource, sourceDoc } from "./loot-filter-store";
import { followMarketPrices } from "./use-market-protection";
import { ExtButton, ExtIcon, ExtTabs } from "../components";

const { t } = useExtI18n();

const tabs = [
  {
    id: "home",
    label: "loot_filter.tab_home",
    icon: "filter",
    view: HomeTab,
  },
  {
    id: "customize",
    label: "loot_filter.tab_customize",
    icon: "palette",
    view: CustomizeTab,
  },
  {
    id: "highlights",
    label: "loot_filter.tab_highlights",
    icon: "star",
    view: PersonalHighlightsTab,
  },
  {
    id: "build",
    label: "loot_filter.tab_build",
    icon: "person",
    view: BuildTab,
  },
  {
    id: "simulate",
    label: "loot_filter.tab_simulate",
    icon: "test",
    view: SimulateTab,
  },
] as const;

const active = ref<(typeof tabs)[number]["id"]>("home");
const tabItems = computed(() =>
  tabs.map(({ id, label, icon }) => ({ value: id, label: t(label), icon })),
);
const current = computed(() => tabs.find((x) => x.id === active.value)?.view);

followMarketPrices();
onMounted(() => {
  if (!sourceDoc.value) loadSource().catch(() => {});
});
</script>

<style scoped>
.lf-muted {
  color: var(--ext-muted);
}
.lf-error {
  display: grid;
  gap: var(--ext-space-2);
  justify-items: start;
}
.lf-icon {
  margin-right: var(--ext-space-2);
}
</style>
