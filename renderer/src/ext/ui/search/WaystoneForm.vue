<template>
  <AppTopicBand
    :title="t('game_search.way_has')"
    :note="t('game_search.way_has_note')"
  >
    <div class="ext-gs__options">
      <div class="ext-gs__tier" :data-on="way.tierOn">
        <AppCheckbox v-model="way.tierOn" class="ext-gs__tier-check">{{
          t("game_search.tier")
        }}</AppCheckbox>
        <AppInput
          v-model.number="way.tierMin"
          class="ext-gs__num"
          type="number"
          min="1"
          max="16"
          :aria-label="t('game_search.tier_min')"
          @input="way.tierOn = true"
        />
        <span>{{ t("game_search.to") }}</span>
        <AppInput
          v-model.number="way.tierMax"
          class="ext-gs__num"
          type="number"
          min="1"
          max="16"
          :aria-label="t('game_search.tier_max')"
          @input="way.tierOn = true"
        />
        <span class="ext-gs__unit" />
      </div>
      <SearchOptionRow
        v-for="p in properties"
        :key="p.id"
        v-model:on="way.props[p.id].on"
        v-model:min="way.props[p.id].min"
        :label="p.label ?? ''"
        percent
      />
    </div>
  </AppTopicBand>
  <AppTopicBand :title="t('game_search.corrupted.label')">
    <AppTabs
      v-model="way.corrupted"
      :tabs="corruptedChoices"
      :label="t('game_search.corrupted.label')"
    />
  </AppTopicBand>
  <AppTopicBand
    v-if="dangers.length"
    :title="t('game_search.exclude', [excludedCount, dangers.length])"
    :note="t('game_search.exclude_hint')"
  >
    <div class="ext-gs__actions">
      <AppButton
        small
        :label="t('game_search.exclude_strong')"
        @click="emit('excludeStrong')"
      />
      <AppButton
        small
        :disabled="!excludedCount"
        :label="t('game_search.exclude_none')"
        @click="way.exclude = []"
      />
    </div>
    <component
      :is="group.strong ? 'div' : AppCollapsible"
      v-for="group in dangerGroups"
      :key="String(group.strong)"
      class="ext-gs__danger-group"
      v-bind="
        group.strong
          ? {}
          : {
              open: false,
              label: t('game_search.mild', [group.excluded, group.list.length]),
            }
      "
    >
      <ul class="ext-gs__list">
        <li v-for="d in group.list" :key="d.statRef">
          <AppCheckbox
            :model-value="way.exclude.includes(d.statRef)"
            @update:model-value="emit('toggleExclude', d.statRef)"
            ><span
              >{{ d.text }}
              <AppBadge
                v-if="d.decision === 'deadly'"
                tone="bad"
                :label="t('game_search.deadly')" /></span
          ></AppCheckbox>
        </li>
      </ul>
    </component>
  </AppTopicBand>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useExtI18n } from "../i18n";
import SearchOptionRow from "./SearchOptionRow.vue";
import type {
  DangerGroup,
  WaystoneDanger,
  WaystoneProperty,
  WayState,
} from "./use-waystone-search";
import {
  AppBadge,
  AppButton,
  AppCheckbox,
  AppCollapsible,
  AppInput,
  AppTabs,
  AppTopicBand,
} from "../components";

defineProps<{
  properties: WaystoneProperty[];
  dangers: WaystoneDanger[];
  dangerGroups: DangerGroup[];
  excludedCount: number;
}>();
/** O objeto é o do composable: os campos são alterados direto nele. */
const way = defineModel<WayState>("way", { required: true });
const emit = defineEmits<{
  excludeStrong: [];
  toggleExclude: [statRef: string];
}>();

const { t } = useExtI18n();
const corruptedChoices = computed(() =>
  (["any", "yes", "no"] as const).map((value) => ({
    value,
    label: t(`game_search.corrupted.${value}`),
  })),
);
</script>

<style src="./search-options.css" scoped></style>
<style scoped>
.ext-gs__tier {
  display: flex;
  align-items: center;
  gap: var(--ext-space-1);
  padding: var(--ext-space-1) var(--ext-space-2);
  border-radius: var(--ext-radius);
  break-inside: avoid;
  color: var(--ext-muted);
}
.ext-gs__tier[data-on="true"] {
  background: var(--ext-selected);
  color: var(--ext-ink);
}
.ext-gs__tier-check {
  flex: 1;
}
.ext-gs__num {
  width: 4.25rem;
}
.ext-gs__unit {
  width: 0.875rem;
}
.ext-gs__list {
  margin: var(--ext-space-1) 0 0;
  padding: 0;
  list-style: none;
  columns: 2 20rem;
  column-gap: var(--ext-space-4);
}
.ext-gs__list li {
  break-inside: avoid;
  margin-bottom: var(--ext-space-2);
}
.ext-gs__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ext-space-2);
}
</style>
