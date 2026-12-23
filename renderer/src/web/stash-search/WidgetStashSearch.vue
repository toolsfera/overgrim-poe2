<template>
  <Widget :config="config" move-handles="corners" :inline-edit="false">
    <!-- [ext] painel do addon: cria e apaga buscas sem abrir as configurações -->
    <ExtFrame corners-only>
      <StashSearchPanel :config="config" @search="stashSearch" />
    </ExtFrame>
  </Widget>
</template>

<script lang="ts">
import type { WidgetSpec } from "../overlay/interfaces.js";
import type { StashSearchWidget } from "./widget.js";

export default {
  widget: {
    type: "stash-search",
    instances: "multi",
    trNameKey: "stash_search.name",
    defaultInstances: (): StashSearchWidget[] => {
      return [
        {
          wmId: 0,
          wmType: "stash-search",
          wmTitle: "Map rolling",
          wmWants: "hide",
          wmZorder: null,
          wmFlags: ["invisible-on-blur"],
          anchor: {
            pos: "tl",
            x: 35,
            y: 46,
          },
          enableHotkeys: true,
          entries: [
            { id: 1, name: "", text: '"Increased Pack Size"', hotkey: null },
            { id: 2, name: "", text: '"Additional Packs"', hotkey: null },
            { id: 3, name: "", text: '"Burning Ground"', hotkey: null },
            { id: 4, name: "", text: '"Less Recovery Rate"', hotkey: null },
          ],
        },
        {
          wmId: 0,
          wmType: "stash-search",
          wmTitle: "Dump sorting",
          wmWants: "hide",
          wmZorder: null,
          wmFlags: ["invisible-on-blur"],
          anchor: {
            pos: "tl",
            x: 34,
            y: 56,
          },
          enableHotkeys: true,
          entries: [
            { id: 1, name: "", text: "Currency", hotkey: null },
            { id: 2, name: "", text: '"Martial Weapon"', hotkey: null },
            { id: 3, name: "", text: "Jewel", hotkey: null },
            { id: 4, name: "", text: '"Waystone Tier"', hotkey: null },
            {
              id: 5,
              name: "",
              text: '"Rarity: Normal"',
              hotkey: null,
            },
            { id: 6, name: "", text: "Trials:", hotkey: null },
          ],
        },
      ];
    },
  } satisfies WidgetSpec,
};
</script>

<script setup lang="ts">
import { inject } from "vue";
import { MainProcess } from "@/web/background/IPC";
import type { WidgetManager } from "../overlay/interfaces.js";

import Widget from "../overlay/Widget.vue";
import ExtFrame from "@/ext/ui/components/ExtFrame.vue"; // [ext]
import StashSearchPanel from "@/ext/ui/floating/StashSearchPanel.vue"; // [ext]

const props = defineProps<{
  config: StashSearchWidget;
}>();

const wm = inject<WidgetManager>("wm")!;

if (props.config.wmFlags[0] === "uninitialized") {
  props.config.wmFlags = ["invisible-on-blur"];
  props.config.anchor = {
    pos: "tl",
    x: Math.random() * (40 - 20) + 20,
    y: Math.random() * (40 - 20) + 20,
  };
  props.config.enableHotkeys = true;
  props.config.entries = []; // [ext] vazia: a janela já abre no formulário
  wm.show(props.config.wmId);
}

function stashSearch(text: string) {
  MainProcess.sendEvent({
    name: "CLIENT->MAIN::user-action",
    payload: { action: "stash-search", text },
  });
}
</script>
