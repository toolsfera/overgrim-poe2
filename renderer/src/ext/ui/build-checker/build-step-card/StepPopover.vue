<template>
  <div class="ext-step__pop">
    <div class="ext-step__pop-inner">
      <header class="ext-step__pop-head">
        <h3>{{ title }}</h3>
        <AppButton
          small
          icon-only
          variant="ghost"
          icon="close"
          :label="t('build_step.close')"
          @click="emit('close')"
        />
      </header>

      <template v-if="group === 'gems' || group === 'all'">
        <p class="ext-step__pop-note">
          {{
            t(hasStep ? "build_step.level" : "build_step.respec.level", {
              level: stepLevel,
            })
          }}
        </p>
        <p v-if="stale" class="ext-step__pop-note">
          {{ t("build_step.stale") }}
        </p>
        <p v-if="pobFailed" class="ext-step__pop-note">
          {{ t("build_step.pob_failed") }}
        </p>
        <RespecNodes
          v-if="respec"
          :respec="respec"
          :titled="hasStep"
          :all="open"
          :source="respecSource"
        />
        <StepGemGroups
          :groups="groups"
          skippable
          @skip="(id) => emit('skip', id)"
        />
      </template>

      <template v-if="group === 'priorities' || group === 'all'">
        <section
          v-if="failingDefences.length && characterLevel !== undefined"
          class="ext-step__pop-section"
          :class="{ 'ext-step__pop-section--sep': group === 'all' }"
        >
          <h4>{{ t("build_step.priorities_defences") }}</h4>
          <DefenceTiles :rows="failingDefences" :level="characterLevel" />
        </section>
        <section v-if="gearRows.length" class="ext-step__pop-section">
          <h4>{{ t("build_step.priorities_gear") }}</h4>
          <ul class="ext-list ext-step__gear-list">
            <li
              v-for="gear in gearRows"
              :key="gear.id"
              class="ext-step__gear-row"
              :data-tone="gear.tone"
            >
              <AppItemSlot
                size="2.25rem"
                :image="gear.image"
                :icon="gear.icon"
              />
              <span class="ext-step__name">
                {{ gear.slotName }}
                <small v-if="gear.itemName">{{ gear.itemName }}</small>
              </span>
              <span class="ext-step__gear-tag" :data-tone="gear.tone">{{
                gear.tag
              }}</span>
            </li>
          </ul>
        </section>
        <div v-if="group === 'priorities'" class="ext-step__pop-foot">
          <AppButton
            small
            variant="primary"
            icon="external"
            :label="t('build_step.open_checker_hint')"
            @click="emit('openChecker')"
          />
        </div>
      </template>
    </div>
  </div>
</template>

<script lang="ts">
export default { name: "ExtStepPopover" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import type { DefenceRow } from "../../../core/build-checker/gear-report";
import type { GuideRespec } from "../../../core/build-plan/guide-respec";
import { AppButton, AppItemSlot } from "../../components";
import { useExtI18n } from "../../i18n";
import DefenceTiles from "../DefenceTiles.vue";
import RespecNodes from "../RespecNodes.vue";
import StepGemGroups from "./StepGemGroups.vue";
import type { SkillChangeGroup } from "./use-step-changes";
import type { StepPopoverGroup } from "./use-step-popover";
import type { UrgentGearRow } from "./use-step-priorities";

/** Os detalhes da faixa enxuta: gemas e respec, o que trocar primeiro, ou os dois. */
const props = defineProps<{
  group: StepPopoverGroup;
  range: { min: number; max: number };
  respecLevel: number;
  stepLevel: number;
  hasStep: boolean;
  stale: boolean;
  pobFailed: boolean;
  respec: GuideRespec | null;
  respecSource: "build" | "stale" | "no_build";
  open: boolean;
  groups: readonly SkillChangeGroup[];
  failingDefences: DefenceRow[];
  /** Nível da build do PoB; sem build, não há defesas para mostrar. */
  characterLevel: number | undefined;
  gearRows: readonly UrgentGearRow[];
}>();
const emit = defineEmits<{
  (event: "close" | "openChecker"): void;
  (event: "skip", id: string): void;
}>();
const { t } = useExtI18n();

const title = computed(() => {
  if (props.group === "gems") {
    return props.hasStep
      ? t("build_step.gems_pop_title", props.range)
      : t("build_step.respec.title", { level: props.respecLevel });
  }

  if (props.group === "priorities") {
    return t("build_step.priorities_pop_title");
  }

  return props.hasStep
    ? t("build_step.title", props.range)
    : t("build_step.respec.title", { level: props.respecLevel });
});
</script>

<style scoped>
.ext-step__pop {
  position: absolute;
  top: calc(100% + 4px);
  z-index: 952;
  width: min(45rem, calc(100vw - 2rem));
  max-height: min(62vh, 30rem);
  overflow-y: auto;
  border: 1px solid var(--ext-edge);
  border-radius: var(--ext-radius);
  background: var(--ext-panel-surface);
  box-shadow: 0 10px 24px rgb(0 0 0 / calc(0.7 * var(--ext-shade)));
}
.ext-step__pop-inner {
  display: flex;
  flex-direction: column;
  gap: var(--ext-space-3);
  padding: var(--ext-space-3);
}
.ext-step__pop-section {
  display: flex;
  flex-direction: column;
  gap: var(--ext-space-2);
}
.ext-step__pop-section--sep {
  margin-top: var(--ext-space-2);
}
.ext-step__pop-section h4 {
  margin: 0;
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
  font-family: var(--ext-font-display);
}
.ext-step__pop-foot {
  display: flex;
  justify-content: flex-end;
  margin-top: var(--ext-space-2);
}
.ext-step__gear-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 16rem), 1fr));
  gap: var(--ext-space-2);
}
.ext-step__gear-row {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
  padding: var(--ext-pad-row);
}
.ext-step__gear-tag {
  font-size: var(--ext-text-xs);
  font-weight: 600;
  white-space: nowrap;
}
.ext-step__gear-tag[data-tone="bad"] {
  color: var(--ext-verdict-skip);
}
.ext-step__gear-tag[data-tone="low"] {
  color: var(--ext-gold);
}
.ext-step__pop-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--ext-space-2);
  margin-bottom: var(--ext-space-1);
}
.ext-step__pop-head h3 {
  margin: 0;
  color: var(--ext-gold);
  font: normal 1rem / 1.2 var(--ext-font-display);
}
.ext-step__pop-note {
  margin: 0;
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-step small {
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-step__name small {
  display: block;
}
</style>
<style scoped src="./step-name.css"></style>
