<template>
  <button
    v-if="visible && openWidget"
    type="button"
    class="ext-theme ext-link ext-base-mods"
    @click="openBaseMods"
  >
    {{ t("crafting.tiers.open_base") }}
  </button>
</template>

<script lang="ts">
export default { name: "ExtBaseModsLink" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import type { ParsedItem } from "@/parser";
import { AppConfig } from "../../adapters/ee2/config";
import { getAddonSettings } from "../../adapters/ee2-config/addon-settings";
import {
  canShowModTiers,
  itemModHashes,
} from "../../adapters/ee2-item/mod-tier-input";
import { showItemInModsByBase } from "../crafting/mods-by-base-store";
import { useOpenWidget } from "../composables/use-open-widget";
import { useExtI18n } from "../i18n";

/** Atalho do price check para "Mods por base", na base e no nível do item. */
const props = defineProps<{ item: ParsedItem }>();

const { t } = useExtI18n();
const openWidget = useOpenWidget();
const visible = computed(
  () =>
    getAddonSettings(AppConfig()).priceCheck.showModTiers &&
    canShowModTiers(props.item),
);

function openBaseMods() {
  showItemInModsByBase(
    props.item.info.refName,
    props.item.itemLevel ?? 82,
    itemModHashes(props.item),
  );
  openWidget?.("ext-mods-by-base");
}
</script>

<style scoped>
.ext-base-mods {
  font-size: 0.8125rem;
}
</style>
