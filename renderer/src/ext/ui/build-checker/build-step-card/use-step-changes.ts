import { computed } from "vue";
import { gemIcon, genericGemIcon } from "../../../adapters/ee2-data/gem-text";
import type { StepChange } from "../../../core/build-plan/stage-step";
import { currentStep } from "../stage-step-store";

/** Uma habilidade da etapa com o que muda nela e nos reforços dela. */
export interface SkillChangeGroup {
  key: string;
  skill: string;
  skillChange?: StepChange;
  supports: StepChange[];
}

export const stepGemIcon = (name: string, support: boolean) =>
  gemIcon(name) ?? genericGemIcon(support);

/** As trocas de gemas da etapa: a lista por habilidade e o começo dela, para a faixa enxuta. */
export function useStepChanges() {
  const range = computed(() => ({
    min: currentStep.value?.min ?? 0,
    max: currentStep.value?.max ?? 0,
  }));
  const changes = computed(() => currentStep.value?.changes ?? []);
  const skillGroups = computed<SkillChangeGroup[]>(() => {
    const bySkill = new Map<string, SkillChangeGroup>();

    for (const change of changes.value) {
      const key =
        change.kind === "support" ? change.skill || change.gem : change.gem;
      let group = bySkill.get(key);

      if (!group) {
        group = { key, skill: key, supports: [] };
        bySkill.set(key, group);
      }

      if (change.kind === "support") {
        group.supports.push(change);
      } else {
        group.skillChange = change;
      }
    }

    return [...bySkill.values()];
  });
  const previewChanges = computed(() => changes.value.slice(0, 3));
  const extraCount = computed(() =>
    Math.max(0, changes.value.length - previewChanges.value.length),
  );

  return { range, skillGroups, previewChanges, extraCount };
}
