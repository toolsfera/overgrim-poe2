<template>
  <aside
    v-if="stepReady"
    v-show="visible"
    ref="aside"
    class="ext-theme ext-appear ext-step"
    :class="{ 'ext-step--compact': compactRow }"
    :style="stripStyle"
    role="status"
  >
    <template v-if="compactRow">
      <StepCompactBar
        ref="compactView"
        :range="range"
        :respec-level="respecLevel"
        :has-step="!!currentStep"
        :has-respec="!!currentRespec"
        :preview-changes="previewChanges"
        :extra-count="extraCount"
        :priorities="buildPriorities"
        :open-group="openGroup"
        :opening-pob="openingPob"
        :guide-url="guideUrl"
        @toggle="toggleGroup"
        @done="finishStep"
        @snooze="snoozeStep"
        @open-pob="openPob"
      />

      <StepPopover
        v-if="openGroup"
        :style="popStyle"
        :group="openGroup"
        :range="range"
        :respec-level="respecLevel"
        :step-level="stepLevel"
        :has-step="!!currentStep"
        :stale="!!currentStep?.stale"
        :pob-failed="pobFailed"
        :respec="currentRespec"
        :respec-source="respecSource"
        :open="open"
        :groups="skillGroups"
        :failing-defences="failingDefenceRows"
        :character-level="selectedBuild?.character.level"
        :gear-rows="urgentGearRows"
        @close="openGroup = null"
        @skip="skipChange"
        @open-checker="openCheckerAndClose"
      />
      <Teleport v-if="openGroup" to="#overlay-window">
        <div class="ext-step-shade" @click="openGroup = null" />
      </Teleport>
    </template>

    <StepFullStrip
      v-else
      :range="range"
      :respec-level="respecLevel"
      :step-level="stepLevel"
      :has-step="!!currentStep"
      :stale="!!currentStep?.stale"
      :open="open"
      :overlay-key="overlayKey"
      :opening-pob="openingPob"
      :pob-failed="pobFailed"
      :guide-url="guideUrl"
      :respec="currentRespec"
      :respec-source="respecSource"
      :groups="skillGroups"
      @done="finishStep"
      @snooze="snoozeStep"
      @open-pob="openPob"
      @skip="skipChange"
    />
  </aside>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { AppConfig } from "../../adapters/ee2/config";
import { pobApp } from "../../adapters/host/build-files-client";
import { useOpenWidget } from "../composables/use-open-widget";
import StepCompactBar from "./build-step-card/StepCompactBar.vue";
import StepFullStrip from "./build-step-card/StepFullStrip.vue";
import StepPopover from "./build-step-card/StepPopover.vue";
import { useStepChanges } from "./build-step-card/use-step-changes";
import { useStepPopover } from "./build-step-card/use-step-popover";
import { useStepPriorities } from "./build-step-card/use-step-priorities";
import { useStepStrip } from "./build-step-card/use-step-strip";
import { selectedBuild } from "./selected-build";
import {
  currentRespec,
  currentStep,
  finishStep,
  skipChange,
  snoozeStep,
  stepGuideLink,
  stepLevel,
  stepReady,
  watchBuildSteps,
} from "./stage-step-store";
import { buildLinkUrl } from "./widget";

/**
 * O que a etapa do guia pede e ainda falta: gemas e o respec da árvore.
 * No modo V3 com overlay aberto, vira uma faixa enxuta padronizada logo abaixo do menu,
 * com detalhes em popover que não empurra o ExtDock nem o ExtSidePanel.
 */
const openWidget = useOpenWidget();
watchBuildSteps();

function openCheckerAndClose() {
  openGroup.value = null;
  openWidget?.("ext-build-checker");
}

const aside = ref<HTMLElement | null>(null);
const compactView = ref<InstanceType<typeof StepCompactBar> | null>(null);
const compactBar = computed(() => compactView.value?.bar ?? null);
const { openGroup, popStyle, toggleGroup } = useStepPopover(aside);
const { open, compactRow, visible, stripStyle } = useStepStrip(
  aside,
  compactBar,
  openGroup,
);
const { range, skillGroups, previewChanges, extraCount } = useStepChanges();
const { failingDefenceRows, urgentGearRows, buildPriorities } =
  useStepPriorities();

const overlayKey = computed(() => AppConfig().overlayKey);
const guideUrl = computed(() => buildLinkUrl(stepGuideLink.value ?? ""));
const respecLevel = computed(() => currentRespec.value?.atLevel ?? 0);
const respecSource = computed(() => {
  const character = selectedBuild.value?.character;

  if (!character?.passives?.length) {
    return "no_build";
  }

  return character.level < respecLevel.value ? "stale" : "build";
});

const openingPob = ref(false);
const pobFailed = ref(false);

async function openPob() {
  openingPob.value = true;
  const result = await pobApp("open");
  openingPob.value = false;
  pobFailed.value = result.isErr() || !result.value.ok;
}
</script>

<style scoped>
.ext-step {
  position: fixed;
  z-index: 900;
  color: var(--ext-ink);
  font-family: var(--ext-font-body);
}
.ext-step__frame {
  width: 100%;
  height: 100%;
}
.ext-step--compact .ext-step__frame {
  width: 100%;
  max-width: 100%;
  height: auto;
}
</style>

<style>
.ext-step-shade {
  position: absolute;
  inset: 0;
  z-index: 950;
  background: rgb(0 0 0 / 0.65);
}
#overlay-window:has(> .ext-step-shade) .ext-step {
  z-index: 951 !important;
}
</style>
