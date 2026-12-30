<template>
  <Widget :config="config" move-handles="corners">
    <AppWindowFrame>
      <CampaignNowPanel class="ext-campaign-now-window" />
    </AppWindowFrame>
  </Widget>
</template>

<script lang="ts">
import { defineComponent, inject, type PropType } from "vue";
import Widget from "../../adapters/ee2/WidgetFrame";
import type { WidgetManager, WidgetSpec } from "../../adapters/ee2/overlay";
import AppWindowFrame from "../layouts/AppWindowFrame.vue";
import { extKey } from "../i18n";
import { BAND_FLAG } from "../layout/window-magnet";
import CampaignNowPanel from "./CampaignNowPanel.vue";
import type { EssencesWidget } from "../crafting/widget";

/** Janela compacta da campanha ao vivo, para deixar aberta num canto enquanto joga. */
export default defineComponent({
  widget: {
    type: "ext-campaign-now",
    instances: "multi",
    trNameKey: extKey("reference.campaign.now.name"),
  } satisfies WidgetSpec,
  components: { Widget, AppWindowFrame, CampaignNowPanel },
  props: {
    config: {
      type: Object as PropType<EssencesWidget>,
      required: true,
    },
  },
  setup(props) {
    const wm = inject<WidgetManager>("wm")!;

    if (props.config.wmFlags[0] === "uninitialized") {
      props.config.anchor = { pos: "tr", x: 98, y: 15 };
      props.config.wmFlags = ["invisible-on-blur", BAND_FLAG];
      wm.show(props.config.wmId);
    }

    return {};
  },
});
</script>

<style scoped>
.ext-campaign-now-window {
  width: min(30rem, 94vw);
  max-height: 80vh;
  overflow-y: auto;
  border: var(--ext-frame);
  border-radius: var(--ext-radius);
}
</style>
