<template>
  <div class="ext-theme ext-settings">
    <AppCallout :text="t('ext.settings.page.item_hotkeys_note')" />
    <AppSection :title="t('ext.settings.page.open_item')">
      <div class="ext-settings__row">
        <label
          >{{ t("item.open_on_wiki")
          }}<unsaved-dot :obj="itemCheck" k="wikiKey" /></label
        ><hotkey-input v-model="wikiKey" />
      </div>
      <div class="ext-settings__row">
        <label
          >{{ t("item.open_on_poedb")
          }}<unsaved-dot :obj="itemCheck" k="poedbKey" /></label
        ><hotkey-input v-model="poedbKey" />
      </div>
      <div v-if="isEnglish" class="ext-settings__row">
        <label
          >{{ t("ext.settings.page.open_coe")
          }}<unsaved-dot :obj="itemCheck" k="craftOfExileKey" /></label
        ><hotkey-input v-model="craftOfExileKey" />
      </div>
      <div v-if="isEnglish" class="ext-settings__row">
        <label
          >{{ t("ext.settings.page.open_filterblade")
          }}<unsaved-dot :obj="itemCheck" k="filterBladeKey" /></label
        ><hotkey-input v-model="filterBladeKey" />
      </div>
      <p v-if="isEnglish" class="ext-settings__hint">
        {{ t("ext.settings.page.open_filterblade_hint") }}
      </p>
    </AppSection>
    <AppSection :title="t('ext.settings.page.find_item')">
      <div class="ext-settings__row">
        <label
          >{{ t("item.find_in_stash")
          }}<unsaved-dot :obj="itemCheck" k="stashSearchKey" /></label
        ><hotkey-input v-model="stashSearchKey" />
      </div>
      <div class="ext-settings__row">
        <label
          >{{ t("item.find_same_price")
          }}<unsaved-dot
            :dirty="
              isFieldDirty(itemCheck, 'samePricedKey') ||
              isFieldDirty(itemCheck, 'samePricedType')
            "
        /></label>
        <AppSelect
          v-model="samePricedType"
          :options="[
            { value: 'price', label: t('item.price') },
            { value: 'both', label: t('item.price_and_item') },
          ]"
        />
        <hotkey-input v-model="samePricedKey" />
      </div>
    </AppSection>
  </div>
</template>

<script lang="ts">
export default {
  name: "item.info",
};
</script>

<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { configProp, configModelValue, findWidget } from "../settings/utils.js";
import type { ItemCheckWidget } from "./widget.js";
import { isFieldDirty } from "@/ext/ui/settings/unsaved/unsaved-store"; // [ext]

import { AppCallout, AppSection, AppSelect } from "@/ext/ui/components"; // [ext]
import HotkeyInput from "../settings/HotkeyInput.vue";

const props = defineProps(configProp());

const isEnglish = computed(() => props.config.language === "en");
// [ext] pontinho de "não salvo"
const itemCheck = computed(() =>
  findWidget<ItemCheckWidget>("item-check", props.config)!,
);
const wikiKey = configModelValue(
  () => findWidget<ItemCheckWidget>("item-check", props.config)!,
  "wikiKey",
);
const poedbKey = configModelValue(
  () => findWidget<ItemCheckWidget>("item-check", props.config)!,
  "poedbKey",
);
const craftOfExileKey = configModelValue(
  () => findWidget<ItemCheckWidget>("item-check", props.config)!,
  "craftOfExileKey",
);
const filterBladeKey = configModelValue(
  () => findWidget<ItemCheckWidget>("item-check", props.config)!,
  "filterBladeKey",
);
const stashSearchKey = configModelValue(
  () => findWidget<ItemCheckWidget>("item-check", props.config)!,
  "stashSearchKey",
);
const samePricedKey = configModelValue(
  () => findWidget<ItemCheckWidget>("item-check", props.config)!,
  "samePricedKey",
);
const samePricedType = configModelValue(
  () => findWidget<ItemCheckWidget>("item-check", props.config)!,
  "samePricedType",
);

const { t } = useI18n();
</script>
