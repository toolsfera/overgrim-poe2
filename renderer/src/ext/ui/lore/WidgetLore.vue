<template>
  <Widget :config="config" move-handles="corners">
    <AppWindowFrame>
      <LorePanel class="ext-lore-window" />
    </AppWindowFrame>
  </Widget>
</template>

<script lang="ts">
import { defineComponent, inject, type PropType } from "vue";
import Widget from "../../adapters/ee2/WidgetFrame";
import type { WidgetManager, WidgetSpec } from "../../adapters/ee2/overlay";
import AppWindowFrame from "../layouts/AppWindowFrame.vue";
import { extKey } from "../i18n";
import LorePanel from "./LorePanel.vue";
import type { EssencesWidget } from "../crafting/widget";

/** Janela da história do jogo, aberta até onde o personagem chegou. */
export default defineComponent({
  widget: {
    type: "ext-lore",
    instances: "multi",
    trNameKey: extKey("lore.name"),
  } satisfies WidgetSpec,
  components: { Widget, AppWindowFrame, LorePanel },
  props: {
    config: {
      type: Object as PropType<EssencesWidget>,
      required: true,
    },
  },
  setup(props) {
    const wm = inject<WidgetManager>("wm")!;

    if (props.config.wmFlags[0] === "uninitialized") {
      props.config.anchor = { pos: "tc", x: 50, y: 8 };
      props.config.wmFlags = ["invisible-on-blur"];
      wm.show(props.config.wmId);
    }

    return {};
  },
});
</script>

<style scoped>
.ext-lore-window {
  width: min(40rem, 94vw);
  max-height: 85vh;
  overflow-y: auto;
  border: var(--ext-frame);
  border-radius: var(--ext-radius);
}
</style>
