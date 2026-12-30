<template>
  <Widget :config="config" move-handles="corners">
    <AppWindowFrame>
      <BasesPanel class="ext-bases-window" />
    </AppWindowFrame>
  </Widget>
</template>

<script lang="ts">
import { defineComponent, inject, type PropType } from "vue";
import Widget from "../../adapters/ee2/WidgetFrame";
import type { WidgetManager, WidgetSpec } from "../../adapters/ee2/overlay";
import AppWindowFrame from "../layouts/AppWindowFrame.vue";
import { extKey } from "../i18n";
import BasesPanel from "./BasesPanel.vue";
import type { EssencesWidget } from "../crafting/widget";

/** Janela "Bases" no overlay. */
export default defineComponent({
  widget: {
    type: "ext-bases",
    instances: "multi",
    trNameKey: extKey("reference.bases.name"),
  } satisfies WidgetSpec,
  components: { Widget, AppWindowFrame, BasesPanel },
  props: {
    config: {
      type: Object as PropType<EssencesWidget>,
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
.ext-bases-window {
  width: min(96rem, 96vw);
  max-height: 85vh;
  overflow-y: auto;
  border: var(--ext-frame);
  border-radius: var(--ext-radius);
}
</style>
