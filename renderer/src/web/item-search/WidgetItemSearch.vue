<template>
  <Widget
    :config="config"
    move-handles="corners"
    :removable="false"
    edit-mode="settings"
  >
    <!-- [ext] painel do addon no lugar da busca por tipo do EE2 -->
    <ExtFrame corners-only v-if="showSearch || pricePins.length">
      <QuickPricePanel :active="showSearch" @check="openPriceCheck" />
    </ExtFrame>
    <UiTimeout
      v-if="!showSearch"
      ref="showTimeout"
      @timeout="makeInvisible"
      class="self-center"
      :ms="4000"
    />
  </Widget>
</template>

<script lang="ts">
import { distance } from "fastest-levenshtein";
import {
  BaseType,
  ITEM_BY_TRANSLATED,
  CLIENT_STRINGS as _$,
  GEM_NS_NAMES,
} from "@/assets/data";
import type { WidgetSpec } from "../overlay/interfaces";
import { ItemSearchWidget } from "./widget.js";

export default {
  widget: {
    type: "item-search",
    trNameKey: "ext.tooltips.item_search_widget", // [ext] nome no tooltip do menu
    instances: "single",
    initInstance: (): ItemSearchWidget => {
      return {
        wmId: 0,
        wmType: "item-search",
        wmTitle: "{icon=fa-search}",
        wmWants: "hide",
        wmZorder: null,
        wmFlags: ["invisible-on-blur"],
        anchor: {
          pos: "tl",
          x: 10,
          y: 20,
        },
        ocrGemsKey: null,
      };
    },
  } satisfies WidgetSpec,
};

function fuzzyFindHeistGem(badStr: string) {
  badStr = badStr.toLowerCase();

  const qualities = [
    ["Anomalous", _$.QUALITY_ANOMALOUS.toString().slice(2, -2)],
    ["Divergent", _$.QUALITY_DIVERGENT.toString().slice(2, -2)],
    ["Phantasmal", _$.QUALITY_PHANTASMAL.toString().slice(2, -2)],
  ];

  let bestMatch: { name: string; altQuality: string };
  let minDist = Infinity;
  for (const name of GEM_NS_NAMES()) {
    for (const [altQuality, reStr] of qualities) {
      const exactStr = reStr.replace("(.*)", name).toLowerCase();
      if (Math.abs(exactStr.length - badStr.length) > 5) {
        continue;
      }

      const dist = distance(badStr, exactStr);
      if (dist < minDist) {
        bestMatch = { name, altQuality };
        if (dist === 0) return bestMatch;
        minDist = dist;
      }
    }
  }
  return bestMatch!;
}
</script>

<script setup lang="ts">
import { shallowRef, nextTick, inject } from "vue";
import { WidgetManager } from "../overlay/interfaces";
import { Host } from "@/web/background/IPC";
import { createVirtualItem, ItemRarity } from "@/parser/ParsedItem";
import { ItemCategory } from "@/parser";
import ExtFrame from "@/ext/ui/components/ExtFrame.vue"; // [ext]
import { addPricePin, pricePins } from "@/ext/ui/floating/price-pins"; // [ext]
import QuickPricePanel from "@/ext/ui/floating/QuickPricePanel.vue"; // [ext]

import Widget from "../overlay/Widget.vue";
import UiTimeout from "@/web/ui/UiTimeout.vue";

const props = defineProps<{
  config: ItemSearchWidget;
}>();

const wm = inject<WidgetManager>("wm")!;
const showTimeout = shallowRef<{ reset: () => void } | null>(null);

nextTick(() => {
  props.config.wmFlags = ["invisible-on-blur"];
});

Host.onEvent("MAIN->CLIENT::ocr-text", (e) => {
  if (e.target !== "heist-gems") return;

  for (const para of e.paragraphs) {
    const res = fuzzyFindHeistGem(para);
    addPricePin(ITEM_BY_TRANSLATED("GEM", res.name)![0]);
    showTimeout.value?.reset();
    props.config.wmFlags = [];
  }
});

const showSearch = wm.active;

function makeInvisible() {
  props.config.wmFlags = ["invisible-on-blur"];
}

function openPriceCheck(e: MouseEvent, info: BaseType) {
  const parsed =
    info.namespace === "GEM"
      ? createVirtualItem({
          category: ItemCategory.Gem,
          info,
          gemLevel: 1,
        })
      : createVirtualItem({
          rarity:
            info.namespace === "UNIQUE" ? ItemRarity.Unique : ItemRarity.Normal,
          info,
        });

  Host.selfDispatch({
    name: "MAIN->CLIENT::item-text",
    payload: {
      clipboard: parsed.rawText,
      item: parsed,
      position: { x: e.clientX, y: e.clientY },
      focusOverlay: true,
      target: "price-check",
    },
  });
}
</script>
