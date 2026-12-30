<template>
  <Widget :config="config" move-handles="corners">
    <AppWindowFrame>
      <UniqueRankingPanel
        v-model:category="config.category"
        :active="config.wmWants === 'show'"
        class="ext-ur-window"
      />
    </AppWindowFrame>
  </Widget>
</template>

<script lang="ts">
import { defineComponent, inject, type PropType } from "vue";
import Widget from "../../adapters/ee2/WidgetFrame";
import AppWindowFrame from "../layouts/AppWindowFrame.vue";
import type { WidgetManager, WidgetSpec } from "../../adapters/ee2/overlay";
import { extKey } from "../i18n";
import UniqueRankingPanel from "./UniqueRankingPanel.vue";
import type { UniqueRankingWidget } from "./widget";

/** Janela do ranking de únicos no overlay; o filtro de categoria fica salvo. */
export default defineComponent({
  widget: {
    type: "ext-unique-ranking",
    instances: "multi",
    trNameKey: extKey("uniques.name"),
  } satisfies WidgetSpec,
  components: { Widget, AppWindowFrame, UniqueRankingPanel },
  props: {
    config: {
      type: Object as PropType<UniqueRankingWidget>,
      required: true,
    },
  },
  setup(props) {
    const wm = inject<WidgetManager>("wm")!;

    if (props.config.wmFlags[0] === "uninitialized") {
      props.config.anchor = { pos: "tc", x: 50, y: 10 };
      props.config.category = null;
      props.config.wmFlags = ["invisible-on-blur"];
      wm.show(props.config.wmId);
    }

    return {};
  },
});
</script>

<style scoped>
.ext-ur-window {
  width: min(62rem, 94vw);
  max-height: 80vh;
  overflow-y: auto;
  border: var(--ext-frame);
  border-radius: var(--ext-radius);
}
</style>
