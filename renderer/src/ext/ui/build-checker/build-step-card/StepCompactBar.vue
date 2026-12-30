<template>
  <AppWindowFrame class="ext-step__frame">
    <div ref="bar" class="ext-step__compact-bar">
      <strong class="ext-step__compact-title">{{
        hasStep
          ? t("build_step.title_short", range)
          : t("build_step.respec_short", { level: respecLevel })
      }}</strong>

      <section
        v-if="previewChanges.length || hasRespec"
        ref="gemsGroup"
        class="ext-step__group"
      >
        <span class="ext-step__group-label">{{
          t("build_step.gems_label")
        }}</span>
        <div class="ext-step__pills">
          <button
            v-for="change in previewChanges"
            :key="change.id"
            type="button"
            class="ext-chip ext-step__pill"
            :data-open="openGroup === 'gems' || undefined"
            :title="
              change.kind === 'support'
                ? supportNote(change)
                : localGemName(gemToCut(change.gem))
            "
            @click="emit('toggle', 'gems', gemsGroup)"
          >
            <img
              v-if="stepGemIcon(change.gem, change.kind === 'support')"
              :src="stepGemIcon(change.gem, change.kind === 'support')"
              alt=""
            />
            <span>{{ localGemName(gemToCut(change.gem)) }}</span>
          </button>
          <button
            v-if="extraCount > 0"
            type="button"
            class="ext-chip ext-step__more-btn"
            :data-open="openGroup === 'gems' || undefined"
            :title="t('build_step.details')"
            @click="emit('toggle', 'gems', gemsGroup)"
          >
            +{{ extraCount }}
          </button>
          <button
            v-if="hasRespec && hasStep"
            type="button"
            class="ext-chip ext-step__pill"
            :data-open="openGroup === 'gems' || undefined"
            @click="emit('toggle', 'gems', gemsGroup)"
          >
            {{ t("build_step.respec_short", { level: respecLevel }) }}
          </button>
        </div>
      </section>

      <section
        v-if="priorities.length"
        ref="prioGroup"
        class="ext-step__group ext-step__group--sep"
      >
        <span class="ext-step__group-label">{{
          t("build_step.gear_label")
        }}</span>
        <div class="ext-step__pills">
          <button
            v-for="item in priorities"
            :key="item.id"
            type="button"
            class="ext-chip ext-step__prio"
            :data-tone="item.tone"
            :data-open="openGroup === 'priorities' || undefined"
            :title="t('build_step.priorities_pop_title')"
            @click="emit('toggle', 'priorities', prioGroup)"
          >
            <img
              v-if="item.image"
              :src="item.image"
              class="ext-step__prio-art"
              alt=""
            />
            <AppIcon
              v-else-if="item.icon"
              :name="item.icon"
              class="ext-step__prio-ico"
            />
            <span class="ext-step__prio-name">{{ item.name }}</span>
            <strong class="ext-step__prio-val">{{ item.value }}</strong>
          </button>
        </div>
      </section>

      <div class="ext-step__compact-actions">
        <AppButton
          small
          :aria-expanded="openGroup === 'all'"
          :label="t('build_step.details')"
          @click="emit('toggle', 'all')"
        />
        <AppButton
          small
          variant="primary"
          icon="check"
          :label="t('build_step.done_short')"
          @click="emit('done')"
        />
        <AppButton
          small
          icon="clock"
          :hint="t('build_step.snooze_hint')"
          :label="t('build_step.snooze_short', { n: SNOOZE_HOURS })"
          @click="emit('snooze')"
        />
        <AppButton
          small
          :disabled="openingPob"
          :hint="t('build_step.pob_hint')"
          :label="t('build_step.pob_short')"
          @click="emit('openPob')"
        />
        <AppButton
          v-if="guideUrl"
          small
          icon="external"
          :href="guideUrl"
          :label="t('build_step.open_guide_short')"
        />
      </div>
    </div>
  </AppWindowFrame>
</template>

<script lang="ts">
export default { name: "ExtStepCompactBar" };
</script>

<script setup lang="ts">
import { ref } from "vue";
import { localGemName } from "../../../adapters/ee2-data/gem-text";
import { SNOOZE_HOURS } from "../../../core/build-plan/stage-notice";
import type { StepChange } from "../../../core/build-plan/stage-step";
import { gemToCut } from "../../../core/reference/gems";
import { AppButton, AppIcon, AppWindowFrame } from "../../components";
import { useExtI18n } from "../../i18n";
import { stepGemIcon } from "./use-step-changes";
import type { StepPopoverGroup } from "./use-step-popover";
import type { PriorityPill } from "./use-step-priorities";

/** A faixa enxuta, com o overlay aberto: a etapa em pílulas e as ações. */
defineProps<{
  range: { min: number; max: number };
  respecLevel: number;
  /** Há trocas de gemas nesta etapa; sem isso, a faixa é só do respec. */
  hasStep: boolean;
  hasRespec: boolean;
  previewChanges: readonly StepChange[];
  extraCount: number;
  priorities: readonly PriorityPill[];
  openGroup: StepPopoverGroup | null;
  openingPob: boolean;
  guideUrl: string | null;
}>();
const emit = defineEmits<{
  /** `anchor`: o grupo clicado, para o quadro abrir embaixo dele. */
  (event: "toggle", group: StepPopoverGroup, anchor?: HTMLElement | null): void;
  (event: "done" | "snooze" | "openPob"): void;
}>();
const { t } = useExtI18n();

const bar = ref<HTMLElement | null>(null);
const gemsGroup = ref<HTMLElement | null>(null);
const prioGroup = ref<HTMLElement | null>(null);
/** A altura da faixa é medida por quem a monta. */
defineExpose({ bar });

const supportNote = (change: StepChange) =>
  t("build_step.in_skill", { skill: localGemName(change.skill ?? "") });
</script>

<style scoped>
.ext-step__compact-bar {
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  gap: var(--ext-space-4);
  width: 100%;
  padding: var(--ext-space-3) var(--ext-window-pad);
  border: var(--ext-frame);
  border-radius: var(--ext-radius);
  background: var(--ext-panel-surface);
  overflow-x: auto;
}
.ext-step__compact-title {
  color: var(--ext-gold);
  font: normal 0.95rem / 1 var(--ext-font-display);
  white-space: nowrap;
  flex-shrink: 0;
}
.ext-step__group {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
  flex-shrink: 0;
}
.ext-step__group--sep {
  padding-left: var(--ext-space-3);
  border-left: 1px solid var(--ext-line);
}
.ext-step__group-label {
  color: var(--ext-muted);
  font-size: 0.7rem;
  font-family: var(--ext-font-display);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  white-space: nowrap;
}
.ext-step__pills {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
  flex-shrink: 0;
}
.ext-step__pill {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-1);
  height: var(--ext-control);
  min-height: var(--ext-control);
  padding: 0 var(--ext-space-2);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
  color: var(--ext-ink);
  font-size: var(--ext-control-sm-text);
  white-space: nowrap;
}
.ext-step__pill:hover,
.ext-step__pill[data-open] {
  border-color: var(--ext-edge-on);
}
.ext-step__pill img {
  width: 1rem;
  height: 1rem;
  object-fit: contain;
}
.ext-step__more-btn {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  height: var(--ext-control);
  min-height: var(--ext-control);
  padding: 0 var(--ext-space-2);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-panel-raised);
  color: var(--ext-muted);
  font-size: var(--ext-control-sm-text);
  white-space: nowrap;
}
.ext-step__more-btn:hover,
.ext-step__more-btn[data-open] {
  border-color: var(--ext-edge-on);
  color: var(--ext-ink);
}
.ext-step__prio {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-1);
  height: var(--ext-control);
  min-height: var(--ext-control);
  padding: 0 var(--ext-space-2);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
  font-size: var(--ext-control-sm-text);
  white-space: nowrap;
}
.ext-step__prio-art {
  width: 1.05rem;
  height: 1.05rem;
  object-fit: contain;
  flex-shrink: 0;
}
.ext-step__prio-ico {
  flex-shrink: 0;
  font-size: 0.8rem;
}
.ext-step__prio-name {
  color: var(--ext-muted);
}
.ext-step__prio-val {
  font-weight: 600;
}
.ext-step__prio[data-tone="bad"] {
  border-color: var(--ext-edge);
  background: linear-gradient(
    90deg,
    color-mix(
      in srgb,
      oklch(from var(--ext-verdict-skip) var(--ext-tint)) 24%,
      var(--ext-well)
    ),
    color-mix(
      in srgb,
      oklch(from var(--ext-verdict-skip) var(--ext-tint)) 6%,
      var(--ext-well)
    )
  );
}
.ext-step__prio[data-tone="bad"] .ext-step__prio-ico,
.ext-step__prio[data-tone="bad"] .ext-step__prio-val {
  color: color-mix(in srgb, var(--ext-verdict-skip) 30%, var(--ext-ink));
}
.ext-step__prio[data-tone="low"] {
  border-color: var(--ext-edge);
  background: linear-gradient(
    90deg,
    color-mix(
      in srgb,
      oklch(from var(--ext-verdict-caution) var(--ext-tint)) 20%,
      var(--ext-well)
    ),
    color-mix(
      in srgb,
      oklch(from var(--ext-verdict-caution) var(--ext-tint)) 5%,
      var(--ext-well)
    )
  );
}
.ext-step__prio[data-tone="low"] .ext-step__prio-ico,
.ext-step__prio[data-tone="low"] .ext-step__prio-val {
  color: var(--ext-gold);
}
.ext-step__prio:hover {
  border-color: var(--ext-edge-on);
}
.ext-step__compact-actions {
  display: flex;
  align-items: center;
  gap: var(--ext-space-1);
  flex-shrink: 0;
  margin-left: auto;
}
.ext-step__compact-actions :deep(.ext-button) {
  height: var(--ext-control);
  min-height: var(--ext-control);
}
</style>
