<template>
  <div class="ext-theme ext-settings ext-settings--fill">
    <AppSection
      :title="t('ext.settings.page.map_mods')"
      :intro="t('ext.settings.page.map_mods_intro')"
    >
      <div class="ext-settings__options">
        <AppInput
          v-model="search"
          type="search"
          :placeholder="t('Search') + '...'"
        />
        <AppSwitch v-model="showNewStats"
          >{{ t(":new_mods_icon")
          }}<unsaved-dot :obj="widget.maps" k="showNewStats"
        /></AppSwitch>
      </div>
      <!-- [ext] o que já foi marcado, por decisão -->
      <AppTabs
        v-model="only"
        :tabs="filters"
        :label="t('ext.map_mods.filter')"
      />
      <AppCollapsible
        v-if="outdatedEntries.length"
        :label="t('ext.maps_outdated.title', [outdatedEntries.length])"
        class="mb-2"
      >
        <p class="ext-settings__hint mb-2">
          {{ t("ext.maps_outdated.hint") }}
        </p>
        <div v-if="outdatedUndo" class="mb-2">
          <AppButton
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
            <AppButton
              v-if="item.replacement"
              small
              icon="swap"
              :label="t('ext.maps_outdated.migrate')"
              @click="migrateOutdated(item.entry, item.replacement)"
            />
            <AppButton
              small
              variant="ghost"
              icon="trash"
              :label="t('ext.maps_outdated.remove')"
              @click="removeOutdated(item.entry)"
            />
          </li>
        </ul>
      </AppCollapsible>
      <!-- [ext] tabela: uma coluna por decisão, com o nome dela no alto -->
      <div class="ext-mapmods">
        <div class="ext-mapmods__head">
          <span>{{ t(":search_stat_col", [filteredStats.length]) }}</span>
          <span v-for="option in MAP_DECISIONS" :key="option.id">
            {{ t(`ext.map_mods.${option.key}`) }}
          </span>
        </div>
        <VirtualScroll
          class="ext-mapmods__rows"
          :items="rows"
          :item-height="ROW_REM * fontSize"
          v-slot="props"
        >
          <SettingsMatcherEntry
            :style="{ position: 'absolute', top: `${props.top}px` }"
            :data-stripe="props.item.odd || undefined"
            :matcher="props.item.stat"
            :selected-stats="selectedStats"
            :profile="profile"
          />
        </VirtualScroll>
      </div>
    </AppSection>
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
  AppButton,
  AppCollapsible,
  AppInput,
  AppSection,
  AppSwitch,
  AppTabs,
} from "@/ext/ui/components"; // [ext]
import { MAP_DECISIONS } from "@/ext/ui/settings/map-decisions"; // [ext]
import VirtualScroll from "@/web/ui/VirtualScroll.vue";
import SettingsMatcherEntry from "./SettingsMatcherEntry.vue";

const props = defineProps(configProp());

const widget = computed(() =>
  findWidget<ItemCheckWidget>("item-check", props.config)!,
);

/** [ext] A decisão de cada mod marcado neste perfil. */
const decided = computed(() => {
  const { profile, selectedStats } = widget.value.maps;
  return new Map(
    selectedStats
      .filter(({ decision }) => decisionHasColor(decision, profile))
      .map(({ matcher, decision }) => [matcher, decision[profile - 1]]),
  );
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
/** [ext] Só os mods com esta decisão; nulo são todos. */
const only = ref<string | null>(null);
const filters = computed(() => [
  {
    value: null,
    label: t("ext.map_mods.all"),
    count: areaStatsDb.value.length,
  },
  ...MAP_DECISIONS.map(({ id, key, icon }) => ({
    value: id,
    label: t(`ext.map_mods.${key}`),
    icon,
    count: areaStatsDb.value.filter(
      ({ matchStr }) => decided.value.get(matchStr) === id,
    ).length,
  })),
]);
const filteredStats = computed<StatMatcher[]>(() => {
  const q = search.value.toLowerCase().split(" ");

  const filtered = areaStatsDb.value.filter((stat) => {
    const searchStr = stat.matchStr.toLowerCase();
    if (!q.every((part) => searchStr.includes(part))) return false;
    return !only.value || decided.value.get(stat.matchStr) === only.value;
  });

  return filtered;
});

/** [ext] Altura da linha, em rem. */
const ROW_REM = 2.5;
const rows = computed(() =>
  filteredStats.value.map((stat, index) => ({ stat, odd: index % 2 === 0 })),
);

const selectedStats = computed(() => widget.value.maps.selectedStats);
const profile = computed(() => widget.value.maps.profile);
const fontSize = computed(() => props.config.fontSize);
const showNewStats = configModelValue(() => widget.value.maps, "showNewStats");
const { t } = useI18nNs("map_check");
</script>

<style scoped>
/* [ext] */
.ext-mapmods {
  --ext-mapmods-cols: minmax(0, 1fr) repeat(3, 5rem);
  --ext-mapmods-row: calc(v-bind(ROW_REM) * 1rem);
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
}
.ext-mapmods__head {
  display: grid;
  grid-template-columns: var(--ext-mapmods-cols);
  align-items: center;
  min-height: 2.25rem;
  overflow-y: scroll;
  scrollbar-gutter: stable;
  background: var(--ext-panel-raised);
  color: var(--ext-muted);
  text-align: center;
}
.ext-mapmods__head::-webkit-scrollbar-track,
.ext-mapmods__head::-webkit-scrollbar-thumb {
  background: none;
}
.ext-mapmods__head > :first-child {
  padding-inline: var(--ext-space-3);
  text-align: start;
}
.ext-mapmods__rows {
  flex: 1;
  overflow-y: scroll !important;
}
</style>
