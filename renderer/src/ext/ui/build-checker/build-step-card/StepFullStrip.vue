<template>
  <AppWindowFrame class="ext-step__frame">
    <div class="ext-step__inner">
      <header class="ext-step__head">
        <h3>
          {{
            hasStep
              ? t("build_step.title", range)
              : t("build_step.respec.title", { level: respecLevel })
          }}
        </h3>
        <p>
          {{
            t(hasStep ? "build_step.level" : "build_step.respec.level", {
              level: stepLevel,
            })
          }}
        </p>
        <p v-if="stale">{{ t("build_step.stale") }}</p>
        <template v-if="open">
          <div class="ext-step__actions">
            <AppButton small icon="check" @click="emit('done')">{{
              t("build_step.done")
            }}</AppButton>
            <AppButton
              small
              icon="clock"
              :hint="t('build_step.snooze_hint')"
              @click="emit('snooze')"
              >{{ t("build_step.snooze", { n: SNOOZE_HOURS }) }}</AppButton
            >
            <AppButton
              small
              :disabled="openingPob"
              :hint="t('build_step.pob_hint')"
              :label="t('build_step.open_pob')"
              @click="emit('openPob')"
            />
            <AppButton
              v-if="guideUrl"
              small
              icon="external"
              :href="guideUrl"
              :label="t('build_step.open_guide')"
            />
          </div>
          <p v-if="pobFailed">{{ t("build_step.pob_failed") }}</p>
        </template>
        <p v-else>
          {{ t("build_step.how_to_open", { key: overlayKey }) }}
        </p>
      </header>

      <RespecNodes
        v-if="respec"
        :respec="respec"
        :titled="hasStep"
        :all="open"
        :source="respecSource"
      />

      <StepGemGroups
        :groups="groups"
        :skippable="open"
        @skip="(id) => emit('skip', id)"
      />
    </div>
  </AppWindowFrame>
</template>

<script lang="ts">
export default { name: "ExtStepFullStrip" };
</script>

<script setup lang="ts">
import { SNOOZE_HOURS } from "../../../core/build-plan/stage-notice";
import type { GuideRespec } from "../../../core/build-plan/guide-respec";
import { AppButton, AppWindowFrame } from "../../components";
import { useExtI18n } from "../../i18n";
import RespecNodes from "../RespecNodes.vue";
import StepGemGroups from "./StepGemGroups.vue";
import type { SkillChangeGroup } from "./use-step-changes";

/**
 * A faixa inteira, ao lado do menu: o aviso que aparece sozinho sobre o jogo (sem os botões)
 * e o overlay aberto fora do modo de painel.
 */
defineProps<{
  range: { min: number; max: number };
  respecLevel: number;
  stepLevel: number;
  hasStep: boolean;
  stale: boolean;
  open: boolean;
  overlayKey: string;
  openingPob: boolean;
  pobFailed: boolean;
  guideUrl: string | null;
  respec: GuideRespec | null;
  respecSource: "build" | "stale" | "no_build";
  groups: readonly SkillChangeGroup[];
}>();
const emit = defineEmits<{
  (event: "done" | "snooze" | "openPob"): void;
  (event: "skip", id: string): void;
}>();
const { t } = useExtI18n();
</script>

<style scoped>
.ext-step__inner {
  display: flex;
  gap: var(--ext-space-4);
  height: 100%;
  padding: var(--ext-space-3) var(--ext-space-4);
  border: var(--ext-frame);
  border-radius: var(--ext-radius);
  background: var(--ext-panel-surface);
}
.ext-step__inner > * {
  min-width: 0;
  overflow-y: auto;
}
/**
 * `:not(:first-child)` e não `* + *`: precisa vencer o `padding: 0` da lista de gemas, que mora
 * em StepGemGroups, qualquer que seja a ordem em que as duas folhas entram.
 */
.ext-step__inner > :not(:first-child) {
  padding-left: var(--ext-space-4);
  border-left: 1px solid var(--ext-line);
}
.ext-step__head {
  display: flex;
  flex: 0 0 14rem;
  flex-direction: column;
  gap: var(--ext-space-2);
}
.ext-step__head h3 {
  color: var(--ext-gold);
  font: 1rem var(--ext-font-display);
}
.ext-step__head p {
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-step__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-2);
}
</style>
