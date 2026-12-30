import { ref, type Ref } from "vue";
import {
  gemIcon,
  genericGemIcon,
  localGemName,
} from "../../adapters/ee2-data/gem-text";
import { askPobEngine } from "../../adapters/host/pob-engine-client";
import { supportReport } from "../../core/build-checker/impact";
import type { Gem } from "../../core/reference/gems";
import type { PobSupportsState } from "./GemCutOverlay.vue";
import { selectedBuildForEngine } from "./selected-build";

/** Os melhores reforços para a habilidade em foco, medidos pelo Path of Building. */
export function usePobSupports(
  gemsByName: Readonly<Ref<ReadonlyMap<string, Gem>>>,
  onChange: () => void,
) {
  const pobOpen = ref(false);
  const pobState = ref<PobSupportsState>({
    loading: false,
    error: false,
    items: [],
  });
  const lastPobQuery = ref<{ skillId: string; skillRef: string } | null>(null);
  const activeTarget = ref<{ skillId: string; skillRef: string } | null>(null);

  function onActiveTarget(
    target: { skillId: string; skillRef: string } | null,
  ) {
    // Outra habilidade em foco: o que o PoB respondeu da anterior não vale mais.
    if (target?.skillId !== activeTarget.value?.skillId) {
      pobOpen.value = false;
    }

    activeTarget.value = target;
  }

  /** Trocar de habilidade no meio da conta descarta a resposta da anterior. */
  let pobRequest = 0;

  async function loadPobSupports(skillId: string, skillRef: string) {
    const request = ++pobRequest;
    const engineBuild = selectedBuildForEngine.value;

    if (!engineBuild) {
      pobState.value = { loading: false, error: true, items: [] };
      return;
    }

    pobState.value = { loading: true, error: false, items: [] };
    const skillsAnswer = await askPobEngine(engineBuild, { op: "skills" });

    if (request !== pobRequest) {
      return;
    }

    if (skillsAnswer.isErr()) {
      pobState.value = { loading: false, error: true, items: [] };
      return;
    }

    const skill = skillsAnswer.value.skills.find(
      (skill) =>
        (skillId && skill.id === skillId) ||
        skill.name === skillRef ||
        skill.name.split(": ")[0] === skillRef,
    );

    if (!skill) {
      pobState.value = { loading: false, error: false, items: [] };
      return;
    }

    const optionsAnswer = await askPobEngine(engineBuild, {
      op: "supports",
      index: skill.index,
    });

    if (request !== pobRequest) {
      return;
    }

    if (optionsAnswer.isErr()) {
      pobState.value = { loading: false, error: true, items: [] };
      return;
    }

    const report = supportReport(
      optionsAnswer.value.options,
      gemsByName.value,
      {
        maxTier: 5,
        uncuttable: false,
        guide: new Set(),
      },
    );
    pobState.value = {
      loading: false,
      error: false,
      items: report.better.slice(0, 5).map((opt) => ({
        name: opt.name,
        label: localGemName(opt.name),
        icon: gemIcon(opt.name) ?? genericGemIcon(true),
        gain: opt.gain,
        tier: opt.tier,
      })),
    };
    onChange();
  }

  function onTogglePob(skillId: string, skillRef: string) {
    if (
      pobOpen.value &&
      lastPobQuery.value?.skillId === skillId &&
      lastPobQuery.value?.skillRef === skillRef
    ) {
      pobOpen.value = false;
      onChange();
      return;
    }

    lastPobQuery.value = { skillId, skillRef };
    pobOpen.value = true;
    loadPobSupports(skillId, skillRef).catch(() => {
      pobState.value = { loading: false, error: true, items: [] };
    });
  }

  /** A tecla do jogo não diz a habilidade: vale a que está em foco. */
  function togglePobInFocus() {
    const target = activeTarget.value ?? lastPobQuery.value;

    if (target) {
      onTogglePob(target.skillId, target.skillRef);
    }
  }

  return { pobOpen, pobState, onActiveTarget, onTogglePob, togglePobInFocus };
}
