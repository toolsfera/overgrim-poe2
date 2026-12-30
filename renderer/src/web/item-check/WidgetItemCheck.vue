<template>
  <Widget
    :config="{ ...config, anchor }"
    move-handles="none"
    :removable="false"
    edit-mode="settings"
  >
    <template v-if="item">
      <MapCheck v-if="isMapLike" :item="item" :config="config.maps" />
      <ItemInfo v-else :item="item" />
    </template>
  </Widget>
</template>

<script lang="ts">
import type { WidgetSpec } from "../overlay/interfaces";
import type { ItemCheckWidget } from "./widget.js";

export default {
  widget: {
    type: "item-check",
    instances: "single",
    initInstance: (): ItemCheckWidget => {
      return {
        wmId: 0,
        wmType: "item-check",
        wmTitle: "",
        wmWants: "hide",
        wmZorder: "exclusive",
        wmFlags: ["hide-on-blur", "menu::skip"],
        hotkey: "Alt + D", // [ext] janela de qualidade do item
        wikiKey: null,
        poedbKey: null,
        craftOfExileKey: null,
        filterBladeKey: null,
        stashSearchKey: null,
        samePricedKey: null,
        samePricedType: "both",
        maps: {
          profile: 1,
          showNewStats: false,
          selectedStats: [
            { matcher: "#% maximum Player Resistances", decision: "w--" },
            {
              matcher: "Monsters reflect #% of Physical Damage",
              decision: "d--",
            },
            {
              matcher: "Monsters reflect #% of Elemental Damage",
              decision: "d--",
            },
            { matcher: "Area contains two Unique Bosses", decision: "g--" },
          ],
        },
      };
    },
  } satisfies WidgetSpec,
};
</script>

<script setup lang="ts">
import { computed, inject, ref } from "vue";
import { MainProcess } from "@/web/background/IPC";
import { ItemCategory, ItemRarity, parseClipboard, ParsedItem } from "@/parser";
import { registerActions } from "./hotkeyable-actions";
import type { WidgetManager } from "../overlay/interfaces";

import Widget from "../overlay/Widget.vue";
import MapCheck from "../map-check/MapCheck.vue";
import ItemInfo from "./ItemInfo.vue";

const props = defineProps<{
  config: ItemCheckWidget;
}>();

const wm = inject<WidgetManager>("wm")!;

const checkPosition = ref({ x: 1, y: 1 });
const item = ref<ParsedItem | null>(null);

registerActions();

MainProcess.onEvent("MAIN->CLIENT::item-text", (e) => {
  if (e.target !== "item-check") return;

  checkPosition.value = e.position;
  item.value = parseClipboard(e.clipboard).unwrapOr(null);
  if (item.value) {
    wm.show(props.config.wmId);
  }
});

props.config.wmWants = "hide";

const isMapLike = computed(() => {
  if (!item.value) return false;
  const {
    category,
    rarity,
    info: { refName },
  } = item.value;
  return (
    (category === ItemCategory.Map && rarity !== ItemRarity.Unique) ||
    category === ItemCategory.HeistContract ||
    category === ItemCategory.HeistBlueprint ||
    category === ItemCategory.Invitation ||
    refName === "Expedition Logbook"
  );
});

const anchor = computed(() => {
  const width = wm.size.value.width;
  const poePanelWidth = wm.poePanelWidth.value;
  const onInventorySide = checkPosition.value.x > window.screenX + width / 2;

  // [ext] O painel de qualidade cresce a partir do topo ao abrir os detalhes.
  const vertical = isMapLike.value ? "c" : "t";
  const horizontal = onInventorySide ? "r" : "l";
  return {
    pos: `${vertical}${horizontal}`,
    y: isMapLike.value ? 50 : 5,
    x:
      ((onInventorySide ? width - poePanelWidth : poePanelWidth) / width) * 100,
  };
});
</script>
