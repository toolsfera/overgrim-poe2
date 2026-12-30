<template>
  <Widget :config="config" move-handles="corners">
    <AppWindowFrame>
      <LookupPanel class="ext-lookup-window" />
    </AppWindowFrame>
  </Widget>
</template>

<script lang="ts">
import { defineComponent, inject, type PropType } from "vue";
import Widget from "../../adapters/ee2/WidgetFrame";
import type { WidgetManager, WidgetSpec } from "../../adapters/ee2/overlay";
import AppWindowFrame from "../layouts/AppWindowFrame.vue";
import { extKey } from "../i18n";
import LookupPanel from "./LookupPanel.vue";
import type { EssencesWidget } from "../crafting/widget";

/** Janela da busca geral ("Consulta") no overlay. */
export default defineComponent({
  widget: {
    type: "ext-lookup",
    instances: "multi",
    trNameKey: extKey("lookup.name"),
  } satisfies WidgetSpec,
  components: { Widget, AppWindowFrame, LookupPanel },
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
.ext-lookup-window {
  width: min(56rem, 94vw);
  max-height: 85vh;
  overflow-y: auto;
  border: var(--ext-frame);
  border-radius: var(--ext-radius);
}
</style>
