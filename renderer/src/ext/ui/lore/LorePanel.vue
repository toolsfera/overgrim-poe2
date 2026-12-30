<template>
  <AppView
    class="ext-lore"
    art="lore"
    :title="t('lore.name')"
    :intro="poe1 ? t('lore.poe1.hint') : limitHint"
  >
    <template #actions>
      <AppTabs
        v-model="state.depth"
        :tabs="depths"
        :label="t('lore.depth.label')"
      />
    </template>

    <template v-if="!error && lore && campaign && act" #toolbar>
      <AppStageTabs
        :model-value="poe1 ? POE1 : act.act"
        :stages="stages"
        :label="t('lore.name')"
        @update:model-value="pickAct"
      />
    </template>

    <AppCallout v-if="error" tone="bad">
      {{ t("reference.load_error", [error]) }}
    </AppCallout>
    <AppCallout
      v-else-if="!lore || !campaign || !act"
      :text="t('reference.loading')"
    />
    <template v-else>
      <LogOff v-if="!poe1 && !state.spoilers" gain="lore" />
      <Poe1Overview v-if="poe1" :full="full" />
      <AppEmptyState
        v-else-if="!act.open"
        scene="lore"
        :headline="t('empty_state.lore_locked_headline')"
        :title="t('empty_state.lore_locked_title')"
        :description="t('lore.act_locked')"
      >
        <AppButton
          variant="primary"
          :label="t('lore.already_passed')"
          @click="gate.ask(act.act)"
        />
      </AppEmptyState>
      <template v-else>
        <LoreActBanner
          :act="act"
          :intro="lore.intro"
          :full="full"
          :here-now="hereNow"
        />
        <LoreActCards
          :act="act"
          :full="full"
          @ask="gate.ask(act.act)"
          @card="setCardRef"
        />
      </template>

      <AppCallout :text="t('lore.credit')" />
    </template>

    <template v-if="!error && lore && campaign && act" #footer>
      <AppSwitch
        v-if="!poe1"
        :model-value="state.spoilers"
        @update:model-value="showAll($event)"
        >{{ t("lore.spoilers") }}</AppSwitch
      >
      <ContextualAi topic="lore" :context="aiContext" />
    </template>
    <SpoilerDialog
      v-if="asking"
      :scope="asking.scope"
      @close="gate.cancel()"
      @confirm="gate.confirm()"
    />
  </AppView>
</template>

<script lang="ts">
import { defineComponent } from "vue";
import LogOff from "../missing/LogOff.vue";
import LoreActBanner from "./lore-panel/LoreActBanner.vue";
import LoreActCards from "./lore-panel/LoreActCards.vue";
import { POE1, useLoreActs } from "./lore-panel/use-lore-acts";
import { useLoreProgress } from "./lore-panel/use-lore-progress";
import Poe1Overview from "./Poe1Overview.vue";
import SpoilerDialog from "./SpoilerDialog.vue";
import ContextualAi from "../ai/ContextualAi.vue";
import {
  AppButton,
  AppEmptyState,
  AppCallout,
  AppStageTabs,
  AppSwitch,
  AppTabs,
  AppView,
} from "../components";
import { useExtI18n } from "../i18n";
import { loreState as state } from "./lore-store";
import { useSpoilerGate } from "./spoiler-gate";

/** A história da campanha, um ato por vez, aberta até onde o personagem chegou. */
export default defineComponent({
  name: "ExtLorePanel",
  components: {
    LogOff,
    AppView,
    ContextualAi,
    AppButton,
    AppEmptyState,
    AppCallout,
    AppStageTabs,
    AppSwitch,
    AppTabs,
    LoreActBanner,
    LoreActCards,
    Poe1Overview,
    SpoilerDialog,
  },
  setup() {
    const { t } = useExtI18n();
    const gate = useSpoilerGate();
    const story = useLoreProgress(gate);
    const view = useLoreActs(story, gate);

    return {
      t,
      state,
      lore: story.lore,
      campaign: story.campaign,
      error: story.error,
      limitHint: story.limitHint,
      act: view.act,
      hereNow: view.hereNow,
      stages: view.stages,
      POE1,
      poe1: view.poe1,
      full: view.full,
      depths: view.depths,
      gate,
      asking: gate.asking,
      pickAct: view.pickAct,
      showAll: view.showAll,
      aiContext: view.aiContext,
      setCardRef: view.setCardRef,
    };
  },
});
</script>

<style scoped>
.ext-lore {
  font-size: 0.875rem;
  color: var(--ext-ink);
}
.ext-lore :deep(.ext-lore-text) {
  max-width: 80rem;
}
</style>
