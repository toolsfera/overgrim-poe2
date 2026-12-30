<template>
  <ol v-if="groups.length" class="ext-step__gem-groups">
    <li v-for="(group, index) in groups" :key="group.key">
      <header class="ext-step__skill-head">
        <b>{{ index + 1 }}</b>
        <img
          v-if="stepGemIcon(group.skill, false)"
          :src="stepGemIcon(group.skill, false)"
          alt=""
        />
        <span class="ext-step__skill-title">
          {{ localGemName(gemToCut(group.skill)) }}
        </span>
        <span
          v-if="group.skillChange"
          class="ext-step__do"
          :data-kind="group.skillChange.kind"
          >{{
            t(
              group.skillChange.kind === "add"
                ? "build_step.action_add"
                : "build_step.action_remove",
            )
          }}</span
        >
        <AppButton
          v-if="skippable && group.skillChange"
          class="ext-step__skip"
          icon-only
          variant="ghost"
          icon="close"
          :label="t('build_step.skip')"
          @click="emit('skip', group.skillChange.id)"
        />
      </header>
      <ul
        v-if="group.supports.length"
        class="ext-list ext-step__skill-supports"
      >
        <li v-for="change in group.supports" :key="change.id">
          <span class="ext-step__do">{{ t("build_step.action_support") }}</span>
          <img
            v-if="stepGemIcon(change.gem, true)"
            :src="stepGemIcon(change.gem, true)"
            alt=""
          />
          <span class="ext-step__name">
            {{ localGemName(gemToCut(change.gem)) }}
          </span>
          <AppButton
            v-if="skippable"
            class="ext-step__skip"
            icon-only
            variant="ghost"
            icon="close"
            :label="t('build_step.skip')"
            @click="emit('skip', change.id)"
          />
        </li>
      </ul>
    </li>
  </ol>
</template>

<script lang="ts">
export default { name: "ExtStepGemGroups" };
</script>

<script setup lang="ts">
import { localGemName } from "../../../adapters/ee2-data/gem-text";
import { gemToCut } from "../../../core/reference/gems";
import { AppButton } from "../../components";
import { useExtI18n } from "../../i18n";
import { stepGemIcon, type SkillChangeGroup } from "./use-step-changes";

/** As trocas de gemas da etapa, por habilidade, na faixa inteira e no quadro de detalhes. */
defineProps<{
  groups: readonly SkillChangeGroup[];
  /** Mostra o "não vou usar"; com o overlay fechado não há como clicar. */
  skippable: boolean;
}>();
const emit = defineEmits<{ (event: "skip", id: string): void }>();
const { t } = useExtI18n();
</script>

<style scoped>
.ext-step__gem-groups,
.ext-step__skill-supports {
  display: flex;
  flex-direction: column;
  gap: var(--ext-space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-step__gem-groups > li {
  display: flex;
  flex-direction: column;
  gap: var(--ext-space-2);
  padding-block: var(--ext-space-1);
}
.ext-step__skill-head {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
  font-weight: 600;
}
.ext-step__skill-head b {
  min-width: 0.9rem;
  color: var(--ext-gold);
  font: normal var(--ext-text-lg) var(--ext-font-display);
}
.ext-step__skill-head img,
.ext-step__skill-supports img {
  flex: none;
  width: 1.5rem;
  height: 1.5rem;
  object-fit: contain;
}
.ext-step__skill-title {
  flex: 1;
  min-width: 0;
}
.ext-step__skill-supports li {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
  padding: var(--ext-space-1) 0 var(--ext-space-1) var(--ext-space-5);
}
.ext-step__do {
  min-width: 3.75rem;
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-step__do[data-kind="add"] {
  color: var(--ext-verdict-run);
}
.ext-step__do[data-kind="remove"] {
  color: var(--ext-verdict-skip);
}
.ext-step .ext-step__skip {
  flex: none;
  margin-left: auto;
}
.ext-step li:not(:hover, :focus-within) .ext-step__skip,
.ext-step header:not(:hover, :focus-within) .ext-step__skip {
  opacity: 0;
}
</style>
<style scoped src="./step-name.css"></style>
