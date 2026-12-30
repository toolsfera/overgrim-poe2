<template>
  <Widget :config="config" move-handles="corners">
    <AppWindowFrame>
      <AugmentsPanel class="ext-aug-window" />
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
import AugmentsPanel from "./AugmentsPanel.vue";

/** Janela do guia de runas, núcleos e ídolos no overlay. */
export default defineComponent({
  widget: {
    type: "ext-augments",
    instances: "multi",
    trNameKey: extKey("crafting.augments.name"),
  } satisfies WidgetSpec,
  components: { Widget, AppWindowFrame, AugmentsPanel },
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
.ext-aug-window {
  width: min(96rem, 96vw);
  max-height: 85vh;
  overflow-y: auto;
  border: var(--ext-frame);
  border-radius: var(--ext-radius);
}
</style>
