<template>
  <Widget :config="config" move-handles="corners">
    <ExtFrame>
      <ModsByBasePanel class="ext-mods-window" />
    </ExtFrame>
  </Widget>
</template>

<script lang="ts">
import { defineComponent, inject, type PropType } from "vue";
import Widget from "../../adapters/ee2/WidgetFrame";
import type { WidgetManager, WidgetSpec } from "../../adapters/ee2/overlay";
import ExtFrame from "../components/ExtFrame.vue";
import { extKey } from "../i18n";
import ModsByBasePanel from "./ModsByBasePanel.vue";
import type { EssencesWidget } from "./widget";

/** Janela "Mods por base" no overlay. */
export default defineComponent({
  widget: {
    type: "ext-mods-by-base",
    instances: "multi",
    trNameKey: extKey("crafting.mods.name"),
  } satisfies WidgetSpec,
  components: { Widget, ExtFrame, ModsByBasePanel },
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
.ext-mods-window {
  width: min(84rem, 94vw);
  max-height: 85vh;
  overflow-y: auto;
  border: var(--ext-frame);
  border-radius: var(--ext-radius);
}
</style>
