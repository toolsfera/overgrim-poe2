<template>
  <Widget :config="config" move-handles="corners" edit-mode="settings">
    <!-- [ext] painel do addon: cria e apaga buscas sem abrir as configurações -->
    <AppWindowFrame corners-only>
      <StashSearchPanel :config="config" @search="stashSearch" />
    </AppWindowFrame>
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
    // [ext] As buscas prontas do EE2 são em inglês: não acham nada nos outros idiomas do jogo.
  } satisfies WidgetSpec,
};
</script>

<script setup lang="ts">
import { inject } from "vue";
import { MainProcess } from "@/web/background/IPC";
import type { WidgetManager } from "../overlay/interfaces.js";

import Widget from "../overlay/Widget.vue";
import AppWindowFrame from "@/ext/ui/layouts/AppWindowFrame.vue"; // [ext]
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
