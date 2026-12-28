<template>
  <div class="ext-theme ext-settings">
    <ExtNote :text="t('settings.clear_hotkey')" />
    <HotkeysGeneric :hotkeys="hotkeys" :repeated="repeated" />
    <ExtSection :title="t('ext.settings.page.find_item')">
      <SettingsHotkey :schema="stashSearchSchema" :repeated="repeated" />
      <div class="ext-settings__row">
        <label
          >{{ t("item.find_same_price")
          }}<unsaved-dot
            :dirty="
              isFieldDirty(itemCheckWidget, 'samePricedKey') ||
              isFieldDirty(itemCheckWidget, 'samePricedType')
            "
          /><span
            v-if="samePricedKey && repeated.has(samePricedKey)"
            class="block text-sm"
            style="color: var(--ext-verdict-caution)"
            >{{ t("ext.hotkeys.repeated") }}</span
          ></label
        >
        <ExtSelect
          v-model="samePricedType"
          :options="[
            { value: 'price', label: t('item.price') },
            { value: 'both', label: t('item.price_and_item') },
          ]"
        />
        <HotkeyInput v-model="samePricedKey" />
      </div>
    </ExtSection>
    <ExtSection :title="t('settings.stash_scroll')">
      <div class="ext-settings__options">
        <ui-radio v-model="stashScroll" :value="true"
          >Ctrl + MouseWheel</ui-radio
        >
        <ui-radio v-model="stashScroll" :value="false">{{
          t("Disabled")
        }}</ui-radio>
        <unsaved-dot :obj="config" k="stashScroll" />
      </div>
    </ExtSection>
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
import { ExtNote, ExtSection, ExtSelect } from "@/ext/ui/components";
import { isFieldDirty } from "@/ext/ui/settings/unsaved/unsaved-store";
import { getAddonSettings } from "@/ext/adapters/ee2-config/addon-settings";
import { repeatedConfigHotkeys } from "@/ext/adapters/ee2-config/config-hotkeys";
import {
  addonHotkeys,
  itemWindowHotkeys,
  savedSearchHotkeys,
} from "@/ext/ui/settings/addon-hotkeys";
import HotkeyInput from "../settings/HotkeyInput.vue";
import SettingsHotkey from "../settings/SettingsHotkey.vue";
import HotkeysGeneric, { HotkeySchema } from "../settings/HotkeysGeneric.vue";

const props = defineProps(configProp());

const itemCheckWidget = computed(() =>
  findWidget<ItemCheckWidget>("item-check", props.config)!,
);
const stashSearchSchema = computed(() => ({
  translationKey: "item.find_in_stash",
  config: _configModelValue(itemCheckWidget.value, "stashSearchKey"),
}));
const samePricedKey = configModelValue(
  () => itemCheckWidget.value,
  "samePricedKey",
);
const samePricedType = configModelValue(
  () => itemCheckWidget.value,
  "samePricedType",
);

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
    // [ext] abrir o item num site (veio da antiga aba Informações do item)
    {
      translationKey: "ext.settings.page.open_item",
      items: [
        {
          translationKey: "item.open_on_wiki",
          config: _configModelValue(itemCheckWidget, "wikiKey"),
        },
        {
          translationKey: "item.open_on_poedb",
          config: _configModelValue(itemCheckWidget, "poedbKey"),
        },
        ...(props.config.language === "en"
          ? [
              {
                translationKey: "ext.settings.page.open_coe",
                config: _configModelValue(itemCheckWidget, "craftOfExileKey"),
              },
              {
                translationKey: "ext.settings.page.open_filterblade",
                hint: "ext.settings.page.open_filterblade_hint",
                config: _configModelValue(itemCheckWidget, "filterBladeKey"),
              },
            ]
          : []),
      ],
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
