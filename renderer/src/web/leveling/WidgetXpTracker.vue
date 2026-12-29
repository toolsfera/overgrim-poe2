<template>
  <Widget
    :config="config"
    :removable="false"
    edit-mode="settings"
    move-handles="top-bottom"
    keep-size
  >
    <!-- [ext] visual e conselho do addon; a conta é a mesma (core/reference/campaign-progress) -->
    <div ref="strip" class="ext-theme">
      <XpThin
        v-if="config.thin"
        :level="playerLevel"
        :known="levelKnown"
        :area="area"
        :resting="resting"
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
        :resting="resting"
        :show-exp="config.showExp"
        :editable="overlayOpen"
        @level="setLevel"
        @thin="swapView"
      />
    </div>
    <XpGameButtons
      :config="config"
      :strip="strip"
      :level="playerLevel"
      :known="levelKnown"
      :area="area"
      :resting="resting"
      @level="setLevel"
    />
  </Widget>
</template>

<script lang="ts">
import {
  computed,
  defineComponent,
  inject,
  onMounted,
  PropType,
  shallowRef,
} from "vue";

import Widget from "../overlay/Widget.vue";
import { WidgetManager, WidgetSpec } from "../overlay/interfaces";
import { XpWidget } from "./widget";
import { useClientLog } from "../client-log/client-log";
import XpStrip from "@/ext/ui/leveling/XpStrip.vue"; // [ext]
import XpThin from "@/ext/ui/leveling/XpThin.vue"; // [ext]
import { restingPlace } from "@/ext/core/reference/areas"; // [ext]
import XpGameButtons from "@/ext/ui/leveling/XpGameButtons.vue"; // [ext]
import { defaultXpAnchor, setXpFormat } from "@/ext/ui/leveling/xp-format"; // [ext]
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
        anchor: defaultXpAnchor(false), // [ext]
        showExp: true,
      };
    },
  } satisfies WidgetSpec,
  components: { Widget, XpGameButtons, XpStrip, XpThin },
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

    function swapView() {
      setXpFormat(props.config, !props.config.thin); // [ext]
    }

    return {
      strip: shallowRef<HTMLElement | null>(null), // [ext]
      swapView,
      overlayOpen: inject<WidgetManager>("wm")!.active, // [ext]
      playerLevel,
      levelKnown,
      // O EE2 só sabe a área depois de entrar em outra; aqui o log antigo já conta.
      area: computed(() => campaignLive.fightLevel),
      resting: computed(() => restingPlace(campaignLive.zone)), // [ext]
      setLevel(level: number) {
        markLevelTyped();
        setPlayerLevel(level);
      },
    };
  },
});
</script>
