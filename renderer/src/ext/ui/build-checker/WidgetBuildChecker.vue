<template>
  <Widget :config="config" move-handles="corners">
    <AppWindowFrame>
      <AppView
        class="ext-bc"
        art="build-checker"
        :title="t('build_checker.name')"
      >
        <template #heading>
          <!-- Com a build escolhida, o cabeçalho diz qual é; o formulário só abre para trocar. -->
          <p v-if="analysis" class="ext-bc__who">
            <strong>{{ t("build_checker.summary", who) }}</strong>
            <span v-if="analysis.planName">{{
              t("build_checker.guide_name", [analysis.planName])
            }}</span>
            <span v-if="liveNote">{{ liveNote }}</span>
          </p>
        </template>
        <template #actions>
          <PobActions
            secondary
            :busy="busy"
            :no-open="!analysis || editing"
            @refresh="refreshLists"
          />
          <AppButton
            v-if="analysis"
            icon="tune"
            :aria-expanded="editing"
            :label="t('build_checker.change_build')"
            :data-pending="!hasGuide || undefined"
            :hint="hasGuide ? undefined : t('build_checker.start.no_guide')"
            @click="editing = !editing"
          />
        </template>

        <AppLoader v-if="reading" :label="t('build_checker.loading')" />
        <LiveCharacterNote
          v-else-if="!analysis"
          :character="liveChar"
          :error="liveError"
        />

        <!-- Ele diz o que falta: só dá para saber depois de ler. -->
        <FollowedGuide v-if="!reading" />
        <BuildSourceForm
          v-if="(!analysis && !reading) || editing"
          v-model="code"
          v-model:link-draft="linkDraft"
          v-model:link-error="linkError"
          v-model:trash-ask="trashAsk"
          :busy="busy"
          :guide-site="guideSite"
          :code-error="codeError"
          :pob-files="pobFiles"
          :plan-files="planFiles"
          :pob-file="config.pobFile"
          :plan-file="config.planFile"
          :pob-folder="pobFolder"
          :has-build="!!analysis"
          :has-guide="hasGuide"
          :pasted="!!(pastedXml || pastedPlan)"
          :worn-hotkey="wornHotkey"
          :build-url="buildUrl"
          :editing-link="editingLink"
          @load="loadCode"
          @choose="choose"
          @clear-pasted="clearPasted"
          @toggle-link="toggleBuildLink"
          @save-link="saveBuildLink"
          @remove-link="removeBuildLink"
          @trash="trashPob"
        />

        <LogOff gain="checker" @on="refreshLive" />

        <p v-if="slow && !reading" class="ext-bc__muted">
          {{ t("build_checker.loading") }}
        </p>
        <p v-for="(e, i) in errors" :key="i" class="ext-bc__error">{{ e }}</p>
        <!-- Quem é o personagem, antes do que melhorar nele: vale para as três abas. -->
        <div v-if="analysis" class="ext-bc__self">
          <h3 v-if="analysis.defences.length" class="ext-bc__title">
            {{ t("build_checker.defence.title") }}
          </h3>
          <DefenceTiles
            v-if="analysis.defences.length"
            :rows="analysis.defences"
            :level="analysis.character.level"
            :aria-label="t('build_checker.defence.title')"
          />
          <AppCallout
            v-if="mismatchText"
            callout
            tone="warn"
            role="status"
            :text="mismatchText"
          />
          <WornChanges
            v-if="analysis.worn.length + analysis.swaps.length > 0"
            :worn="analysis.worn"
            :swaps="analysis.swaps"
            @undo-worn="undoWorn"
            @undo-swap="undoSwap"
          />
        </div>
        <h3 v-if="analysis" class="ext-bc__title">
          {{ t("build_checker.improvements") }}
        </h3>
        <BuildCheckerReport v-if="analysis" ref="report" :analysis="analysis" />
        <BuildReportTips
          v-if="analysis"
          :notes="[
            ...(report?.tips ?? []),
            analysis.worn.length ? t('build_checker.worn.estimate') : '',
            analysis.swaps.length ? t('build_checker.gems.swapped_note') : '',
          ]"
        />

        <template v-if="analysis" #footer>
          <div class="ext-bc__tools">
            <AppButton
              v-if="openWidget"
              icon="craft"
              @click="openWidget('ext-upgrade')"
              :label="t('upgrade.name')"
            />
            <ContextualAi topic="build" :context="aiContext" />
          </div>
        </template>
      </AppView>
    </AppWindowFrame>
  </Widget>
</template>

<script lang="ts">
import { computed, defineComponent, inject, ref, type PropType } from "vue";
import Widget from "../../adapters/ee2/WidgetFrame";
import type { WidgetManager, WidgetSpec } from "../../adapters/ee2/overlay";
import { AppConfig } from "../../adapters/ee2/config";
import { getAddonSettings } from "../../adapters/ee2-config/addon-settings";
import type { BuildAnalysis } from "../../core/build-checker/analyze-build";
import { campaignLive } from "../reference/campaign-live";
import ContextualAi from "../ai/ContextualAi.vue";
import { useSlowFlag } from "../composables/use-slow-flag";
import { useOpenWidget } from "../composables/use-open-widget";
import PobActions from "./PobActions.vue";
import { extKey, useExtI18n } from "../i18n";
import LogOff from "../missing/LogOff.vue";
import BuildCheckerReport from "./BuildCheckerReport.vue";
import BuildReportTips from "./BuildReportTips.vue";
import DefenceTiles from "./DefenceTiles.vue";
import FollowedGuide from "./FollowedGuide.vue";
import BuildSourceForm from "./widget-build-checker/BuildSourceForm.vue";
import LiveCharacterNote from "./widget-build-checker/LiveCharacterNote.vue";
import WornChanges from "./widget-build-checker/WornChanges.vue";
import { useBuildAnalysis } from "./widget-build-checker/use-build-analysis";
import { useBuildImport } from "./widget-build-checker/use-build-import";
import { useBuildLink } from "./widget-build-checker/use-build-link";
import { useBuildWatch } from "./widget-build-checker/use-build-watch";
import { useLiveCharacter } from "./widget-build-checker/use-live-character";
import type { BuildCheckerWidget } from "./widget";
import { selectedPlan } from "./selected-build";
import {
  AppButton,
  AppWindowFrame,
  AppLoader,
  AppCallout,
  AppView,
} from "../components";

/**
 * Janela do build checker no overlay. O personagem em jogo vem do log do jogo; a build a
 * analisar só vem de um XML do PoB ou de um código colado quando o usuário escolhe (nunca
 * sozinha) e pode ser tirada. O guia, opcional, vem de um `.build.json` da pasta do jogo.
 * As escolhas ficam salvas na config do widget.
 */
export default defineComponent({
  widget: {
    type: "ext-build-checker",
    instances: "multi",
    trNameKey: extKey("build_checker.name"),
  } satisfies WidgetSpec,
  components: {
    LogOff,
    BuildCheckerReport,
    BuildReportTips,
    BuildSourceForm,
    ContextualAi,
    DefenceTiles,
    AppButton,
    AppWindowFrame,
    AppLoader,
    AppCallout,
    AppView,
    FollowedGuide,
    LiveCharacterNote,
    PobActions,
    Widget,
    WornChanges,
  },
  props: {
    config: {
      type: Object as PropType<BuildCheckerWidget>,
      required: true,
    },
  },
  setup(props) {
    const wm = inject<WidgetManager>("wm")!;
    const { t } = useExtI18n();
    const openWidget = useOpenWidget();
    const report = ref<InstanceType<typeof BuildCheckerReport> | null>(null);

    if (props.config.wmFlags[0] === "uninitialized") {
      props.config.anchor = { pos: "tl", x: 10, y: 15 };
      props.config.pobFile = null;
      props.config.planFile = null;
      props.config.wmFlags = ["invisible-on-blur"];
      wm.show(props.config.wmId);
    }

    /** A análise na tela; quem a preenche é `useBuildAnalysis`. */
    const analysis = ref<BuildAnalysis | null>(null);
    // A ordem das chamadas é a dos `watch`: a importação já baixa o link salvo ao ser criada.
    const live = useLiveCharacter(analysis);
    const build = useBuildAnalysis(props, analysis, live.refreshLive);
    const slow = useSlowFlag(build.busy);
    const link = useBuildLink(props, build.pastedXml);
    const source = useBuildImport(props, build);
    useBuildWatch(
      props,
      wm,
      analysis,
      build,
      live.refreshLive,
      source.loadLink,
    );

    /** O formulário de escolher a build; fechado quando já há uma. */
    const editing = ref(false);
    const wornHotkey = computed(
      () => getAddonSettings(AppConfig()).wornItem.hotkey,
    );
    const aiContext = computed(() => {
      const current = analysis.value;

      if (!current || build.busy.value) {
        return null;
      }

      return {
        build: current.character,
        guide: current.planName,
        findings: current.findings,
        campaignAreaId: live.mismatchText.value
          ? undefined
          : campaignLive.areaId || undefined,
      };
    });
    /** Do arquivo ou colado: com ele e o personagem, não falta nada. */
    const hasGuide = computed(() => !!selectedPlan.value);

    return {
      t,
      report,
      openWidget,
      analysis,
      editing,
      wornHotkey,
      aiContext,
      slow,
      hasGuide,
      ...live,
      ...build,
      ...link,
      ...source,
    };
  },
});
</script>

<style scoped>
.ext-bc {
  width: 30rem;
  max-height: 75vh;
  overflow-y: auto;
  color: var(--ext-ink);
  border: var(--ext-frame);
  border-radius: var(--ext-radius);
}
.ext-bc__who {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0 var(--ext-space-3);
  margin: 0;
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-bc__who strong {
  color: var(--ext-ink);
  font: normal var(--ext-text-lg) var(--ext-font-display);
}
.ext-bc__self {
  /* Respiro do título e das abas: as defesas são um bloco à parte. */
  margin-block: var(--ext-space-3);
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--ext-space-3);
}
.ext-bc__title {
  margin: 0;
  color: var(--ext-gold);
  font: normal var(--ext-text-box) / 1.3 var(--ext-font-display);
}
.ext-bc__tools {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: var(--ext-space-2);
  min-width: 0;
}
/* Aberta, a resposta usa o resto da linha e os dois botões continuam lado a lado. */
.ext-bc__tools > .ext-context-ai[data-open="true"] {
  flex: 1;
  min-width: 0;
}
</style>
<style scoped src="./widget-build-checker/checker-text.css"></style>
