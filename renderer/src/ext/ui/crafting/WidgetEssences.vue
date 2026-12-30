<template>
  <Widget :config="config" move-handles="corners">
    <AppWindowFrame>
      <EssencesPanel class="ext-ess-window" />
    </AppWindowFrame>
  </Widget>
</template>

<script lang="ts">
import { defineComponent, inject, type PropType } from "vue";
import Widget from "../../adapters/ee2/WidgetFrame";
import AppWindowFrame from "../layouts/AppWindowFrame.vue";
import type { WidgetManager, WidgetSpec } from "../../adapters/ee2/overlay";
import { extKey } from "../i18n";
import EssencesPanel from "./EssencesPanel.vue";
import type { EssencesWidget } from "./widget";

/** Janela do guia de essências no overlay. */
export default defineComponent({
  widget: {
    type: "ext-essences",
    instances: "multi",
    trNameKey: extKey("crafting.essences.name"),
  } satisfies WidgetSpec,
  components: { Widget, AppWindowFrame, EssencesPanel },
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
.ext-ess-window {
  width: min(90rem, 94vw);
  max-height: 85vh;
  overflow-y: auto;
  border: var(--ext-frame);
  border-radius: var(--ext-radius);
}
</style>
