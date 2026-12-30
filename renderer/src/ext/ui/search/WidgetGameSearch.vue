<template>
  <Widget :config="config" move-handles="corners">
    <AppWindowFrame>
      <GameSearchPanel class="ext-gs-window" />
    </AppWindowFrame>
  </Widget>
</template>

<script lang="ts">
import { defineComponent, inject, type PropType } from "vue";
import Widget from "../../adapters/ee2/WidgetFrame";
import AppWindowFrame from "../layouts/AppWindowFrame.vue";
import type { WidgetManager, WidgetSpec } from "../../adapters/ee2/overlay";
import { extKey } from "../i18n";
import GameSearchPanel from "./GameSearchPanel.vue";
import type { GameSearchWidget } from "./widget";

/** Janela do gerador de busca do jogo no overlay. */
export default defineComponent({
  widget: {
    type: "ext-game-search",
    instances: "multi",
    trNameKey: extKey("game_search.name"),
  } satisfies WidgetSpec,
  components: { Widget, AppWindowFrame, GameSearchPanel },
  props: {
    config: {
      type: Object as PropType<GameSearchWidget>,
      required: true,
    },
  },
  setup(props) {
    const wm = inject<WidgetManager>("wm")!;

    if (props.config.wmFlags[0] === "uninitialized") {
      props.config.anchor = { pos: "tc", x: 50, y: 10 };
      props.config.wmFlags = ["invisible-on-blur"];
      wm.show(props.config.wmId);
    }

    return {};
  },
});
</script>

<style scoped>
.ext-gs-window {
  width: min(64rem, 94vw);
  max-height: 85vh;
  overflow-y: auto;
  border: var(--ext-frame);
  border-radius: var(--ext-radius);
}
</style>
