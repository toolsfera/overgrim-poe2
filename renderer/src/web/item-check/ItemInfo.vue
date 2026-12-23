<template>
  <div
    class="flex shrink-0 flex-col border-4 border-gray-900 bg-gray-800 text-gray-200"
    style="
      width: min(36rem, calc(100vw - var(--game-panel, 0px)));
      max-height: 90vh;
      overflow-y: auto;
    "
  >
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
    <ItemQuality v-else :item="item">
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
    <div class="flex items-center gap-1 bg-gray-900 py-1">
      <button class="btn flex-1" @click="openWiki">wiki</button>
      <button class="btn flex-1" @click="openPoedb">poedb</button>
      <button class="btn flex-1" @click="openFilterBlade">filter</button>
      <button v-if="showCoE" class="btn flex-1" @click="openCoE">CoE</button>
      <i class="fa-solid fa-ellipsis-vertical text-gray-600"></i>
      <button class="btn flex-1 whitespace-nowrap" @click="stashSearch">
        {{ t("item.find_in_stash") }}
      </button>
      <button
        v-if="showPrice"
        class="btn flex-1 whitespace-nowrap"
        @click="findByPrice"
        :title="t('ext.tooltips.find_same_price')"
        :aria-label="t('ext.tooltips.find_same_price')"
      >
        <i class="fas fa-dollar text-xs" />
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import type { ParsedItem } from "@/parser";
import { itemIsModifiable } from "@/parser";
import * as actions from "./hotkeyable-actions";
import ItemQuality from "@/ext/ui/pricing/ItemQuality.vue"; // [ext]
import ItemTitle from "@/ext/ui/pricing/ItemTitle.vue"; // [ext]
import ChargedItemReview from "@/ext/ui/pricing/ChargedItemReview.vue";
import { isChargedItem } from "@/ext/adapters/ee2-item/charged-item";

const props = defineProps<{
  item: ParsedItem;
}>();

const { t } = useI18n();

function stashSearch() {
  actions.findSimilarItems(props.item);
}
function openWiki() {
  actions.openWiki(props.item);
}
function openPoedb() {
  actions.openPoedb(props.item);
}
function openCoE() {
  actions.openCoE(props.item);
}
function openFilterBlade() {
  actions.openFilterBlade(props.item);
}

function findByPrice() {
  actions.findSamePricedItems(props.item);
}

const showCoE = computed(() => {
  const { item } = props;
  return item.info.craftable && itemIsModifiable(item);
});

const showPrice = computed(() => props.item.note);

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
