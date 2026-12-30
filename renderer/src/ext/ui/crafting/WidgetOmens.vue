<template>
  <Widget :config="config" move-handles="corners">
    <AppWindowFrame>
      <OmensPanel class="ext-omen-window" />
    </AppWindowFrame>
  </Widget>
</template>

<script lang="ts">
import { defineComponent, inject, type PropType } from "vue";
import Widget from "../../adapters/ee2/WidgetFrame";
import AppWindowFrame from "../layouts/AppWindowFrame.vue";
import type {
  WidgetManager,
  WidgetSpec,
  Anchor,
  Widget as WidgetConfig,
} from "../../adapters/ee2/overlay";
import { extKey } from "../i18n";
import OmensPanel from "./OmensPanel.vue";

/** Janela do guia de presságios no overlay. */
export default defineComponent({
  widget: {
    type: "ext-omens",
    instances: "multi",
    trNameKey: extKey("crafting.omens.name"),
  } satisfies WidgetSpec,
  components: { Widget, AppWindowFrame, OmensPanel },
  props: {
    config: {
      type: Object as PropType<WidgetConfig & { anchor: Anchor }>,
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
.ext-omen-window {
  width: min(64rem, 94vw);
  max-height: 85vh;
  overflow-y: auto;
  border: var(--ext-frame);
  border-radius: var(--ext-radius);
}
</style>
