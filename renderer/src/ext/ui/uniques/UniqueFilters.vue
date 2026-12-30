<template>
  <div class="ext-filters">
    <AppTabs v-model="view" nav :tabs="viewTabs" />
    <GuideSearch v-model="query" guide="ranking" :results="count" />
  </div>
  <div class="ext-filters">
    <AppTabs
      :model-value="category"
      :tabs="categoryTabs"
      @update:model-value="emit('update:category', $event as string | null)"
    />
    <div
      class="ext-ur__tier-chips"
      role="group"
      :aria-label="t('uniques.col_tier')"
    >
      <button
        v-for="tt in tierTabs"
        :key="String(tt.value)"
        type="button"
        class="ext-chip ext-ur__tier-chip"
        :aria-pressed="tier === tt.value"
        @click="tier = tt.value"
      >
        {{ tt.label }}
      </button>
    </div>
    <span class="ext-total">{{ t("uniques.total", [count]) }}</span>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import type { RankedUnique, UniqueCategory } from "../../core/uniques/ranking";
import GuideSearch from "../crafting/GuideSearch.vue";
import { useExtI18n } from "../i18n";
import type { IconName } from "../icons/icons";
import type { UniqueView } from "./use-unique-rows";
import { AppTabs } from "../components";

const TIERS = ["S", "A", "B", "C", "D"] as const;
const CATEGORY_ICONS: Record<UniqueCategory, IconName> = {
  weapon: "weapon",
  armour: "body",
  accessory: "ring",
  jewel: "gem",
  flask: "flask",
  charm: "edit",
  relic: "relic",
  tablet: "tablet",
};
const CATEGORIES: UniqueCategory[] = [
  "weapon",
  "armour",
  "accessory",
  "jewel",
  "flask",
  "charm",
  "relic",
  "tablet",
];

const props = defineProps<{
  /** Todos os únicos com preço: só as categorias que aparecem viram aba. */
  ranked: readonly RankedUnique[];
  category: string | null;
  /** Quantos passam nos filtros. */
  count: number;
}>();
const view = defineModel<UniqueView>("view", { required: true });
const tier = defineModel<string | null>("tier", { required: true });
const query = defineModel<string>("query", { required: true });
const emit = defineEmits<{ "update:category": [category: string | null] }>();

const { t } = useExtI18n();

const categories = computed(() => {
  const present = new Set(props.ranked.map((unique) => unique.category));
  return CATEGORIES.filter((category) => present.has(category));
});

const viewTabs = computed(() =>
  (
    [
      ["all", "coins"],
      ["build", "person"],
      ["rising", "trend-up"],
    ] as const
  ).map(([value, icon]) => ({
    value,
    icon,
    label: t(`uniques.view.${value}`),
    hint: t(`uniques.view_hint.${value}`),
  })),
);
const categoryTabs = computed(() => [
  { value: null, label: t("uniques.all_categories") },
  ...categories.value.map((id) => ({
    value: id,
    icon: CATEGORY_ICONS[id],
    label: t(`uniques.category.${id}`),
  })),
]);
const tierTabs = computed(() => [
  { value: null, label: t("uniques.all_tiers") },
  ...TIERS.map((id) => ({
    value: id,
    label: id,
    hint: t(`uniques.tier_hint.${id}`),
  })),
]);
</script>

<style scoped>
.ext-filters :deep(.ext-gsearch) {
  flex: 1 1 14rem;
}
.ext-ur__tier-chips {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-1);
}
.ext-ur__tier-chip {
  height: var(--ext-control);
  padding: 0 var(--ext-control-sm-pad);
  font-size: var(--ext-control-sm-text);
  font-variant-numeric: tabular-nums;
}
</style>
