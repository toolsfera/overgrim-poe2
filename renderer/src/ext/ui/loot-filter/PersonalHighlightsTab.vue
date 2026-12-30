<template>
  <AppMasterDetail ref="layout">
    <template #list>
      <div v-for="group in groups" :key="group.title" class="ext-pick-group">
        <h3>{{ group.title }}</h3>
        <div
          class="ext-pick-group__rows"
          role="listbox"
          :aria-label="group.title"
        >
          <AppSelectableRow
            v-for="row in group.rows"
            :key="row.value"
            :name="row.label"
            :note="row.note"
            :selected="row.value === currentView"
            @click="pick(row.value)"
          >
            <template v-if="row.count" #end>{{ row.count }}</template>
          </AppSelectableRow>
        </div>
      </div>
    </template>
    <div class="ext-part">
      <HighlightList
        v-if="currentView === 'list'"
        :catalog="catalog"
        @open-resale="pick('resale')"
        @go="pick($event)"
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
    </div>
  </AppMasterDetail>
</template>

<script setup lang="ts">
import { computed, ref, useTemplateRef } from "vue";
import { AppSelectableRow, AppMasterDetail } from "../components";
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
  resaleBases,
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

const rowOf = (value: (typeof views)[number]) => ({
  value,
  label: t(`loot_filter.highlights.views.${value}`),
  note: t(`loot_filter.highlights.view_notes.${value}`),
  count: { list: total.value, resale: resaleBases.value.length }[
    value as string
  ],
});
const groups = computed(() => [
  { title: t("loot_filter.tab_highlights"), rows: [rowOf("list")] },
  {
    title: t("loot_filter.highlights.add_from"),
    rows: views.slice(1).map(rowOf),
  },
]);
const layout = useTemplateRef("layout");

function pick(view: (typeof views)[number]) {
  currentView.value = view;
  return layout.value?.reveal();
}

function addSuggestions(suggestions: PersonalHighlight[]) {
  const additions = suggestions.filter(
    (entry) => !alreadyAdded.value.has(entry.baseType),
  );

  if (!additions.length) {
    return;
  }

  setPersonalHighlights({
    enabled:
      (!!sourceDoc.value && supportsPersonalHighlights(sourceDoc.value)) ||
      !!overrides.value.personalHighlights?.enabled,
    entries: [...entries.value, ...additions],
  });
}
</script>
