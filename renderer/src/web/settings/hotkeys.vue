<template>
  <div class="max-w-md p-2">
    <div class="mb-2 rounded bg-gray-700 px-2 py-1 leading-none">
      <i class="fas fa-info-circle"></i> {{ t("settings.clear_hotkey") }}
    </div>
    <div class="mb-8 flex flex-col gap-4">
      <HotkeysGeneric :hotkeys="hotkeys" :repeated="repeated" />
    </div>
    <div class="mb-8 flex">
      <label class="flex-1"
        >{{ t("settings.stash_scroll")
        }}<unsaved-dot :obj="config" k="stashScroll"
      /></label>
      <div class="flex gap-x-4">
        <ui-radio v-model="stashScroll" :value="true" class="font-poe"
          >Ctrl + MouseWheel</ui-radio
        >
        <ui-radio v-model="stashScroll" :value="false">{{
          t("Disabled")
        }}</ui-radio>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
export default {
  name: "settings.hotkeys",
};
</script>

<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import {
  configProp,
  configModelValue,
  _configModelValue,
  findWidget,
} from "./utils";
import { PriceCheckWidget, DelveGridWidget } from "@/web/overlay/interfaces";
import { ItemCheckWidget } from "../item-check/widget.js";

import UiRadio from "@/web/ui/UiRadio.vue";
// [ext]
import { getAddonSettings } from "@/ext/adapters/ee2-config/addon-settings";
import { repeatedConfigHotkeys } from "@/ext/adapters/ee2-config/config-hotkeys";
import {
  addonHotkeys,
  itemWindowHotkeys,
  savedSearchHotkeys,
} from "@/ext/ui/settings/addon-hotkeys";
import HotkeysGeneric, { HotkeySchema } from "../settings/HotkeysGeneric.vue";

const props = defineProps(configProp());

const hotkeys = computed<HotkeySchema[]>(() => {
  const priceCheckWidget = findWidget<PriceCheckWidget>(
    "price-check",
    props.config,
  )!;
  const itemCheckWidget = findWidget<ItemCheckWidget>(
    "item-check",
    props.config,
  )!;
  const delveGridWidget = findWidget<DelveGridWidget>(
    "delve-grid",
    props.config,
  )!;
  const savedSearches = savedSearchHotkeys(props.config); // [ext]
  const itemWindows = itemWindowHotkeys(props.config); // [ext]
  return [
    // [ext] as janelas do item: tudo junto ou uma a uma
    {
      translationKey: "ext.hotkeys.item",
      items: [
        {
          translationKey: "ext.hotkeys.all",
          hint: "ext.hotkeys.all_hint",
          config: _configModelValue(priceCheckWidget, "hotkeyLocked"),
        },
        itemWindows.price,
        {
          translationKey: "ext.hotkeys.build_only",
          config: _configModelValue(itemCheckWidget, "hotkey"),
        },
        itemWindows.craft,
      ],
    },
    {
      translationKey: "price_check.name",
      items: [
        {
          translationKey: "price_check.hotkey",
          config: {
            modKey: _configModelValue(priceCheckWidget, "hotkeyHold"),
            nonModKey: _configModelValue(priceCheckWidget, "hotkey"),
          },
        },
      ],
    },
    {
      translationKey: "settings.overlay",
      config: _configModelValue(props.config, "overlayKey"),
      required: true,
    },
    {
      translationKey: "settings.delve_grid",
      config: _configModelValue(delveGridWidget, "toggleKey"),
    },
    // [ext] atalhos do addon, todos num lugar só
    {
      translationKey: "ext.hotkeys.group",
      items: addonHotkeys(props.config),
    },
    ...(savedSearches.length
      ? [
          {
            translationKey: getAddonSettings(props.config).gameSearch
              .hotkeysEnabled
              ? "ext.hotkeys.searches"
              : "ext.hotkeys.searches_off",
            items: savedSearches,
          },
        ]
      : []),
  ];
});
const repeated = computed(() => repeatedConfigHotkeys(props.config)); // [ext]

const stashScroll = configModelValue(() => props.config, "stashScroll");

const { t } = useI18n();
</script>
