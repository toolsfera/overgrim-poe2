<template>
  <Widget
    :config="config"
    :removable="false"
    :inline-edit="false"
    move-handles="top-bottom"
    keep-size
  >
    <!-- [ext] visual e conselho do addon; a conta é a mesma (core/reference/campaign-progress) -->
    <XpThin
      v-if="config.thin"
      :level="playerLevel"
      :known="levelKnown"
      :area="area"
      :show-exp="config.showExp"
      :editable="overlayOpen"
      @level="setLevel"
      @full="swapView"
    />
    <XpStrip
      v-else
      :level="playerLevel"
      :known="levelKnown"
      :area="area"
      :show-exp="config.showExp"
      :editable="overlayOpen"
      @level="setLevel"
      @thin="swapView"
    />
  </Widget>
</template>

<script lang="ts">
import { computed, defineComponent, inject, onMounted, PropType } from "vue";

import Widget from "../overlay/Widget.vue";
import { WidgetManager, WidgetSpec } from "../overlay/interfaces";
import { XpWidget } from "./widget";
import { useClientLog } from "../client-log/client-log";
import XpStrip from "@/ext/ui/leveling/XpStrip.vue"; // [ext]
import XpThin from "@/ext/ui/leveling/XpThin.vue"; // [ext]
import {
  levelKnown,
  markLevelTyped,
  seedCharacterLevel,
} from "@/ext/ui/leveling/character-level"; // [ext]
import {
  campaignLive,
  loadCampaignHistory,
} from "@/ext/ui/reference/campaign-live"; // [ext]

export default defineComponent({
  widget: {
    type: "experience-tracker",
    trNameKey: "ext.tooltips.xp_widget", // [ext] nome no tooltip do menu
    instances: "single",
    initInstance: (): XpWidget => {
      return {
        wmId: 0,
        wmType: "experience-tracker",
        wmTitle: "XP",
        wmWants: "hide",
        wmZorder: null,
        wmFlags: [],
        anchor: {
          pos: "bc",
          x: 68,
          y: 98,
        },
        showExp: true,
      };
    },
  } satisfies WidgetSpec,
  components: { Widget, XpStrip, XpThin },
  props: {
    config: {
      type: Object as PropType<XpWidget>,
      required: true,
    },
  },
  setup(props) {
    const { playerLevel, setPlayerLevel } = useClientLog();

    onMounted(() => {
      seedCharacterLevel(setPlayerLevel).catch(() => undefined);
      loadCampaignHistory(); // [ext]
    });

    // [ext] Cada versão lembra o lugar dela; a fina começa em cima da barra de XP do jogo.
    function swapView() {
      const { config } = props;
      const here = { ...config.anchor };
      config.anchor = config.otherAnchor ?? { pos: "bc", x: 51.2, y: 98.4 };
      config.otherAnchor = here;
      config.thin = !config.thin;
    }

    return {
      swapView,
      overlayOpen: inject<WidgetManager>("wm")!.active, // [ext]
      playerLevel,
      levelKnown,
      // O EE2 só sabe a área depois de entrar em outra; aqui o log antigo já conta.
      area: computed(() => campaignLive.fightLevel),
      setLevel(level: number) {
        markLevelTyped();
        setPlayerLevel(level);
      },
    };
  },
});
</script>
