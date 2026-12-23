<template>
  <section class="lf-personal">
    <nav
      class="lf-personal__views"
      :aria-label="t('loot_filter.highlights.views_label')"
    >
      <ExtTabs v-model="currentView" :tabs="ownTabs" />
      <span class="lf-personal__add">{{
        t("loot_filter.highlights.add_from")
      }}</span>
      <ExtTabs v-model="currentView" :tabs="sourceTabs" />
    </nav>

    <HighlightList
      v-if="currentView === 'list'"
      :catalog="catalog"
      @open-resale="currentView = 'resale'"
      @go="currentView = $event"
    />
    <LootCurationPanel v-show="currentView === 'curation'" />
    <LootHighlightSuggestions
      v-show="currentView === 'build' || currentView === 'craft'"
      :view="currentView === 'craft' ? 'craft' : 'build'"
      :catalog="catalog"
      :already-added="alreadyAdded"
      @add="addSuggestions"
    />
    <ResalePanel v-if="currentView === 'resale'" />
    <MarketItemsPanel v-if="currentView === 'market'" />
  </section>
</template>

<script setup lang="ts">
import { ExtTabs } from "../components";
import { computed, ref } from "vue";
import { supportsPersonalHighlights } from "../../core/loot-filter/personal-highlights";
import type { PersonalHighlight } from "../../core/loot-filter/types";
import { useExtI18n } from "../i18n";
import { equipmentBases } from "./base-catalog";
import HighlightList from "./HighlightList.vue";
import LootCurationPanel from "./LootCurationPanel.vue";
import LootHighlightSuggestions from "./LootHighlightSuggestions.vue";
import MarketItemsPanel from "./MarketItemsPanel.vue";
import ResalePanel from "./ResalePanel.vue";
import {
  overrides,
  setPersonalHighlights,
  sourceDoc,
} from "./loot-filter-store";

const { t } = useExtI18n();
/** Primeiro o que já está no filtro; depois, de onde trazer mais. */
const views = [
  "list",
  "curation",
  "build",
  "craft",
  "resale",
  "market",
] as const;
const currentView = ref<(typeof views)[number]>("list");

const catalog = computed(equipmentBases);
const entries = computed(
  () => overrides.value.personalHighlights?.entries ?? [],
);
const total = computed(
  () => entries.value.length + (overrides.value.curatedDrops?.length ?? 0),
);
const alreadyAdded = computed(
  () => new Set(entries.value.map((entry) => entry.baseType)),
);

const tabOf = (value: (typeof views)[number]) => ({
  value,
  label: t(`loot_filter.highlights.views.${value}`),
});
const ownTabs = computed(() => [
  { ...tabOf("list"), count: total.value || undefined },
]);
const sourceTabs = computed(() => views.slice(1).map(tabOf));

function addSuggestions(suggestions: PersonalHighlight[]) {
  const additions = suggestions.filter(
    (entry) => !alreadyAdded.value.has(entry.baseType),
  );
  if (!additions.length) return;
  setPersonalHighlights({
    enabled:
      (!!sourceDoc.value && supportsPersonalHighlights(sourceDoc.value)) ||
      !!overrides.value.personalHighlights?.enabled,
    entries: [...entries.value, ...additions],
  });
}
</script>

<style scoped>
.lf-personal {
  display: grid;
  gap: var(--ext-space-3);
}
.lf-personal__views {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-1);
}
.lf-personal__add {
  margin-inline: var(--ext-space-3) var(--ext-space-1);
  color: var(--ext-muted);
  font-size: 0.85em;
}
</style>
