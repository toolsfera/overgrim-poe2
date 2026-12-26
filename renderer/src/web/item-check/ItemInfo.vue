<template>
  <div
    class="relative flex shrink-0 flex-col border-4 border-gray-900 bg-gray-800 text-gray-200"
    :style="{
      width: `min(${compact ? COMPACT_REM : 36}rem, calc(100vw - var(--game-panel, 0px)))`,
      maxHeight: '90vh',
      overflowY: 'auto',
    }"
  >
    <!-- [ext] -->
    <CompactToggle
      v-if="!isChargedItem(item)"
      class="absolute right-1 top-1 z-10"
    />
    <!-- [ext] O título e o veredito compartilham o cabeçalho ilustrado. -->
    <template v-if="isChargedItem(item) && !item.isUnidentified">
      <header
        class="ext-theme ext-banner ext-banner--compact"
        style="--ext-banner: var(--ext-banner-item-quality)"
      >
        <ItemTitle :item="item" class="ext-item-info__title" />
      </header>
      <ChargedItemReview :item="item" />
    </template>
    <ItemQuality v-else :item="item" :compact="compact">
      <template #title>
        <ItemTitle
          v-if="item.rarity"
          :item="item"
          class="ext-item-info__title"
        />
        <h3 v-else class="ext-item-info__title">{{ itemName }}</h3>
      </template>
    </ItemQuality>
    <div
      v-if="weaponDPS"
      class="mx-auto my-2 grid gap-x-4"
      style="grid-template-columns: auto auto"
    >
      <div>{{ t("item.physical_dps") }}</div>
      <div class="text-right">{{ weaponDPS.phys }}</div>
      <div>{{ t("item.elemental_dps") }}</div>
      <div class="text-right">{{ weaponDPS.elem }}</div>
      <div>{{ t("item.total_dps") }}</div>
      <div class="text-right">{{ weaponDPS.total }}</div>
    </div>
    <ItemCheckLinks v-if="!compact" :item="item" :native="true" />
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import type { ParsedItem } from "@/parser";
import ItemCheckLinks from "./ItemCheckLinks.vue";
import ItemQuality from "@/ext/ui/pricing/ItemQuality.vue"; // [ext]
import ItemTitle from "@/ext/ui/pricing/ItemTitle.vue"; // [ext]
import CompactToggle from "@/ext/ui/pricing/CompactToggle.vue"; // [ext]
import { COMPACT_REM, isCompact } from "@/ext/ui/pricing/compact-mode"; // [ext]
import ChargedItemReview from "@/ext/ui/pricing/ChargedItemReview.vue";
import { isChargedItem } from "@/ext/adapters/ee2-item/charged-item";

const props = defineProps<{
  item: ParsedItem;
}>();

const { t } = useI18n();
// [ext] Frascos, amuletos de carga e afins já são curtos.
const compact = computed(() => isCompact() && !isChargedItem(props.item));

const weaponDPS = computed(() => {
  const { item } = props;
  if (!item.weaponAS) return undefined;
  const pdps = Math.round(item.weaponAS * (item.weaponPHYSICAL ?? 0));
  const edps = Math.round(item.weaponAS * (item.weaponELEMENTAL ?? 0));
  return { phys: pdps, elem: edps, total: pdps + edps };
});

const itemName = computed(() => props.item.info.name);
</script>

<style scoped>
.ext-item-info__title,
.ext-item-info__title.ext-item-title {
  margin: 0;
  text-align: start;
}
h3.ext-item-info__title {
  font-family: var(--ext-font-display);
}
</style>
