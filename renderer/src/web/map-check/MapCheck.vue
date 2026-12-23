<template>
  <div
    class="ext-theme ext-map-check border-4 border-gray-900"
    style="min-width: 20rem; max-width: min(100vw - var(--game-panel), 30rem)"
  >
    <!-- [ext] Arte separada das linhas de mods e dos avisos. -->
    <header class="ext-banner ext-banner--compact ext-map-check__head">
      <div class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h3 class="ext-map-check__title">{{ mapName }}</h3>
        <div class="flex items-baseline gap-2 text-gray-300">
          <span>{{ t("map_check.profile") }}</span>
          <div class="flex gap-0.5">
            <button
              v-for="profile in profiles"
              :key="profile.text"
              @click="profile.select"
              :class="{ 'border border-gray-600': profile.active }"
              class="w-6 bg-gray-800"
            >
              {{ profile.text }}
            </button>
          </div>
        </div>
      </div>
    </header>
    <!-- [ext] veredito de waystone do addon -->
    <WaystoneVerdict :item="item" :config="config" />
    <FullscreenImage v-if="image" :src="image" style="height: auto" />
    <div v-if="!mapStats.length" class="px-8 py-2">
      {{ t("map_check.no_mods") }}
    </div>
    <div v-else class="flex flex-col py-2">
      <!-- [ext] ext-mark: aviso do addon na linha do mod -->
      <MapStatButton
        v-for="(stat, i) in mapStats"
        :key="stat.matcher + stat.type"
        :stat="stat"
        :config="config"
        :ext-mark="waystone.marks.value[i]"
      />
      <div
        v-for="stat of item.unknownModifiers"
        :key="stat.type + '/' + stat.text"
        class="px-8 py-1"
      >
        <span class="text-orange-400"
          >{{ t("Not recognized modifier") }} &mdash;</span
        >
        {{ stat.text }}
      </div>
    </div>
    <div v-if="hasOutdatedTranslation" class="bg-gray-700 px-8 py-2">
      {{ t("map_check.has_outdated") }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { ItemRarity, ParsedItem } from "@/parser";
import { prepareMapStats } from "./prepare-map-stats";
import { type MapCheckConfig, isOutdated } from "./common.js";

import MapStatButton from "./MapStatButton.vue";
import FullscreenImage from "@/web/ui/FullscreenImage.vue";
// [ext] veredito de waystone do addon
import WaystoneVerdict from "@/ext/ui/waystone/WaystoneVerdict.vue";
import { useWaystoneEvaluation } from "@/ext/ui/waystone/use-waystone-evaluation";

const props = defineProps<{
  item: ParsedItem;
  config: MapCheckConfig;
}>();

const { t } = useI18n();

// [ext] avisos do addon por linha de mod
const waystone = useWaystoneEvaluation(
  () => props.item,
  () => props.config,
);

const hasOutdatedTranslation = computed<boolean>(() => {
  const { profile } = props.config;
  return props.config.selectedStats.some((entry) => isOutdated(profile, entry));
});

const mapName = computed(() => props.item.info.name);

const image = computed(() =>
  props.item.rarity === ItemRarity.Unique && props.item.isUnidentified
    ? undefined
    : props.item.info.map?.screenshot,
);

const mapStats = computed(() => prepareMapStats(props.item));

const profiles = computed(() => {
  const ROMAN_NUMERALS = ["I", "II", "III"];
  return ROMAN_NUMERALS.map((text, i) => ({
    text,
    active: props.config.profile === i + 1,
    select: () => {
      props.config.profile = i + 1;
    },
  }));
});
</script>

<style scoped>
.ext-map-check {
  background: var(--ext-panel-surface);
}
.ext-map-check .ext-map-check__head {
  --ext-banner: var(--ext-banner-campaign);
  margin: 0;
}
.ext-map-check__title {
  font-family: var(--ext-font-display);
}
</style>
