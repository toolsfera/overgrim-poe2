<template>
  <div class="ext-theme ext-settings ext-settings--fill">
    <ExtSection
      :title="t('ext.settings.page.map_mods')"
      :intro="t('ext.settings.page.map_mods_intro')"
    >
      <div class="ext-settings__options">
        <ExtInput
          v-model="search"
          type="search"
          :placeholder="t('Search') + '...'"
        />
        <ExtSwitch v-model="onlySelected" :label="t(':search_selected')" />
        <ExtSwitch v-model="showNewStats"
          >{{ t(":new_mods_icon")
          }}<unsaved-dot :obj="widget.maps" k="showNewStats"
        /></ExtSwitch>
      </div>
      <ExtFold
        v-if="outdatedEntries.length"
        :label="t('ext.maps_outdated.title', [outdatedEntries.length])"
        class="mb-2"
      >
        <p class="ext-settings__hint mb-2">
          {{ t("ext.maps_outdated.hint") }}
        </p>
        <div v-if="outdatedUndo" class="mb-2">
          <ExtButton
            small
            variant="ghost"
            icon="undo"
            :label="t('ext.maps_outdated.undo')"
            @click="restoreOutdated"
          />
        </div>
        <ul class="ext-list flex flex-col gap-1">
          <li
            v-for="item in outdatedEntries"
            :key="item.entry.matcher"
            class="flex flex-wrap items-center gap-2 p-1 text-sm"
          >
            <span class="min-w-0 flex-1">{{ item.entry.matcher }}</span>
            <ExtButton
              v-if="item.replacement"
              small
              icon="swap"
              :label="t('ext.maps_outdated.migrate')"
              @click="migrateOutdated(item.entry, item.replacement)"
            />
            <ExtButton
              small
              variant="ghost"
              icon="trash"
              :label="t('ext.maps_outdated.remove')"
              @click="removeOutdated(item.entry)"
            />
          </li>
        </ul>
      </ExtFold>
      <div class="flex items-baseline py-1 shadow">
        <div class="flex-1 px-2 leading-none">
          {{ t(":search_stat_col", [filteredStats.length]) }}
        </div>
        <div
          class="flex items-center gap-x-1 text-center"
          style="padding-right: calc(0.875rem + 2.35rem)"
        >
          <!-- [ext] dicas dos ícones -->
          <i
            class="fas fa-exclamation-triangle w-8 bg-orange-600 py-1"
            :title="t('ext.tooltips.map_warning')"
          ></i>
          <i
            class="fas fa-skull-crossbones w-8 bg-red-700 py-1"
            :title="t('ext.tooltips.map_deadly')"
          ></i>
          <i
            class="fas fa-check w-8 bg-green-700 py-1"
            :title="t('ext.tooltips.map_good')"
          ></i>
        </div>
      </div>
      <VirtualScroll
        class="flex-1"
        style="overflow-y: scroll"
        :items="filteredStats"
        :item-height="2 * fontSize"
        v-slot="props"
      >
        <SettingsMatcherEntry
          :style="{ position: 'absolute', top: `${props.top}px` }"
          :matcher="props.item"
          :selected-stats="selectedStats"
          :profile="profile"
        />
      </VirtualScroll>
    </ExtSection>
  </div>
</template>

<script lang="ts">
import { STATS_ITERATOR } from "@/assets/data";
import {
  StatMatcher,
  StatTag,
  decisionHasColor,
  isOutdated,
} from "./common.js";

export default {
  name: "map_check.name",
};

function tagToShowOrder(tag?: StatTag): number {
  switch (tag) {
    case StatTag.UberMapExclusive:
      return 1;
    case StatTag.HeistExclusive:
      return 2;
  }
  return 0;
}

function findAllAreaMods(): StatMatcher[] {
  const out: StatMatcher[] = [];
  for (const stat of STATS_ITERATOR("AreaMods")) {
    if (!stat.fromAreaMods && !stat.fromUberAreaMods && !stat.fromHeistAreaMods)
      continue;

    const tag =
      stat.fromHeistAreaMods && !stat.fromAreaMods
        ? StatTag.HeistExclusive
        : stat.fromUberAreaMods && !stat.fromAreaMods
          ? StatTag.UberMapExclusive
          : undefined;

    for (const c of stat.matchers) {
      out.push({ matchStr: c.string, tag });
    }
  }
  out.sort(
    (a, b) =>
      tagToShowOrder(a.tag) - tagToShowOrder(b.tag) ||
      a.matchStr.localeCompare(b.matchStr),
  );
  return out;
}
</script>

<script setup lang="ts">
import { computed, ref } from "vue";
import { useI18nNs } from "@/web/i18n";
import { configProp, findWidget, configModelValue } from "../settings/utils";
import type { ItemCheckWidget } from "../item-check/widget.js";

import {
  ExtButton,
  ExtFold,
  ExtInput,
  ExtSection,
  ExtSwitch,
} from "@/ext/ui/components"; // [ext]
import VirtualScroll from "@/web/ui/VirtualScroll.vue";
import SettingsMatcherEntry from "./SettingsMatcherEntry.vue";

const props = defineProps(configProp());

const widget = computed(() =>
  findWidget<ItemCheckWidget>("item-check", props.config)!,
);

const selectedProfileMatchers = computed(() => {
  const { profile } = widget.value.maps;
  const matchers = new Set<string>();
  for (const entry of widget.value.maps.selectedStats) {
    if (decisionHasColor(entry.decision, profile)) {
      matchers.add(entry.matcher);
    }
  }
  return matchers;
});

const normalizeMatcher = (s: string) =>
  s
    .toLowerCase()
    .replace(/[#\d]+/g, "#")
    .replace(/\s+/g, " ")
    .trim();

const outdatedEntries = computed(() => {
  const { profile, selectedStats } = widget.value.maps;
  const byNorm = new Map<string, string>();
  for (const stat of areaStatsDb.value) {
    byNorm.set(normalizeMatcher(stat.matchStr), stat.matchStr);
  }
  return selectedStats
    .filter((entry) => isOutdated(profile, entry))
    .map((entry) => {
      const candidate = byNorm.get(normalizeMatcher(entry.matcher));
      return {
        entry,
        replacement:
          candidate && candidate !== entry.matcher ? candidate : undefined,
      };
    });
});

const outdatedUndo = ref<typeof widget.value.maps.selectedStats | null>(null);
function snapshotSelected() {
  outdatedUndo.value = JSON.parse(
    JSON.stringify(widget.value.maps.selectedStats),
  );
}
function migrateOutdated(
  entry: ItemCheckWidget["maps"]["selectedStats"][number],
  replacement: string,
) {
  snapshotSelected();
  entry.matcher = replacement;
}
function removeOutdated(
  entry: ItemCheckWidget["maps"]["selectedStats"][number],
) {
  snapshotSelected();
  widget.value.maps.selectedStats = widget.value.maps.selectedStats.filter(
    (item) => item !== entry,
  );
}
function restoreOutdated() {
  if (outdatedUndo.value) {
    widget.value.maps.selectedStats = outdatedUndo.value;
    outdatedUndo.value = null;
  }
}

const areaStatsDb = computed(() => findAllAreaMods());
const search = ref("");
const onlySelected = ref(false);
const filteredStats = computed<StatMatcher[]>(() => {
  const q = search.value.toLowerCase().split(" ");

  const filtered = areaStatsDb.value.filter((stat) => {
    const searchStr = stat.matchStr.toLowerCase();
    if (!q.every((part) => searchStr.includes(part))) return false;
    if (onlySelected.value) {
      return selectedProfileMatchers.value.has(stat.matchStr);
    }
    return true;
  });

  return filtered;
});

const selectedStats = computed(() => widget.value.maps.selectedStats);
const profile = computed(() => widget.value.maps.profile);
const fontSize = computed(() => props.config.fontSize);
const showNewStats = configModelValue(() => widget.value.maps, "showNewStats");
const { t } = useI18nNs("map_check");
</script>
