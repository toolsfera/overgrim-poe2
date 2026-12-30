import { computed, ref, shallowRef, watch } from "vue";
import { AppConfig } from "../../adapters/ee2/config";
import { fetchCurrentCharacter } from "../../adapters/host/build-files-client";
import { loadPassiveTree } from "../../adapters/ext-data/load-crafting-data";
import { useToolStorage } from "../../adapters/host/tool-storage";
import {
  compareWithLive,
  guideFitsLive,
} from "../../core/build-checker/live-match";
import { guideRespec, respecLevels } from "../../core/build-plan/guide-respec";
import type { PassiveTree } from "../../core/build-plan/passive-tree";
import {
  isSnoozed,
  shouldAnnounce,
  snooze,
  stageId,
  type StageNoticeMemory,
} from "../../core/build-plan/stage-notice";
import { stageStep } from "../../core/build-plan/stage-step";
import { useExtI18n } from "../i18n";
import { campaignLive } from "../reference/campaign-live";
import { offerUndo, showToast } from "../toast/toast-store";
import {
  awaitingBuildFile,
  selectedBuild,
  selectedBuildKey,
  selectedPlan,
} from "./selected-build";
import { defineExtStore } from "../stores/define-ext-store";

interface StepChoices extends StageNoticeMemory {
  /** Começo da etapa que o jogador já marcou como feita. */
  done: number;
  /** Mudanças que ele não vai fazer (`StepChange.id`). */
  skipped: string[];
  /** Nível do último respec do guia que ele já marcou como feito. */
  respec?: number;
}

/** Escolhas de cada build com o seu guia; as mais antigas saem. */
const MAX_BUILDS = 10;
const PUSH_MS = 15_000;
const TOAST_MS = 12_000;

const stored = useToolStorage<Record<string, StepChoices>>("build-steps", {});

/** O guia escolhido, mesmo sem uma build do PoB para comparar. */
const plan = computed(() => selectedBuild.value?.plan ?? selectedPlan.value);
const key = computed(
  () => `${selectedBuildKey.value}|${plan.value?.name ?? ""}`,
);
const choices = computed<StepChoices>(
  () => stored.value[key.value] ?? { done: 0, skipped: [] },
);

function save(patch: Partial<StepChoices>) {
  const others = Object.entries(stored.value).filter(
    ([name]) => name !== key.value,
  );
  stored.value = Object.fromEntries([
    ...others.slice(1 - MAX_BUILDS),
    [key.value, { ...choices.value, ...patch }],
  ]);
}

const store = defineExtStore("stage-step", {
  scope: "character",
  state: () => ({
    /** Última subida de nível do log, para antes da primeira desta sessão. */
    loggedLevel: ref<{
      name: string;
      className: string;
      level: number;
    } | null>(null),
    /** O aviso apareceu sozinho por cima do jogo, por alguns segundos. */
    stepPushed: ref(false),
    /** Conferido ao abrir o overlay: ninguém fica olhando o aviso voltar. */
    checkedAt: ref(Date.now()),
  }),
  stored: ["build-steps"],
});
const { loggedLevel, checkedAt } = store;
export const { stepPushed } = store;
const live = computed(() =>
  campaignLive.charLevel > 0
    ? {
        name: campaignLive.charName,
        className: campaignLive.charClass,
        level: campaignLive.charLevel,
      }
    : loggedLevel.value,
);

/** O log diz que quem está em jogo é de outra classe: o guia é de outro personagem. */
const otherCharacter = computed(() =>
  selectedBuild.value
    ? compareWithLive(selectedBuild.value.character, live.value)?.kind ===
      "other-class"
    : !guideFitsLive(plan.value?.ascendancyId, live.value),
);
/** O PoB pode estar à frente do log (personagem importado depois da última leitura). */
export const stepLevel = computed(() =>
  Math.max(live.value?.level ?? 0, selectedBuild.value?.character.level ?? 0),
);
/** A build salva ficou para trás do personagem: o que ela diz pode já não valer. */
export const buildLag = computed(() => {
  const saved = selectedBuild.value?.character.level;
  return saved && !otherCharacter.value && stepLevel.value > saved
    ? { saved, now: stepLevel.value }
    : null;
});
export const stepGuideLink = computed(() => plan.value?.link);

/** O que falta para a etapa do guia no nível de agora; `null` sem guia ou com outro personagem. */
export const currentStep = computed(() => {
  const build = selectedBuild.value;

  if (!build?.plan || otherCharacter.value) {
    return null;
  }

  const step = stageStep(
    build.character,
    build.plan,
    stepLevel.value,
    choices.value.skipped,
  );
  return step.changes.length && choices.value.done < step.min ? step : null;
});

/** Só carregada quando o guia escolhido tem respec. */
const passiveTree = shallowRef<PassiveTree | null>(null);
/** O respec que o guia pede no nível de agora e ainda não foi feito. */
export const currentRespec = computed(() => {
  if (!plan.value || !passiveTree.value || otherCharacter.value) {
    return null;
  }

  const character = selectedBuild.value?.character;
  const respec = guideRespec(
    plan.value,
    passiveTree.value,
    stepLevel.value,
    character?.passives?.length
      ? { level: character.level, hashes: character.passives }
      : undefined,
  );
  return respec && (choices.value.respec ?? 0) < respec.atLevel ? respec : null;
});

const inTown = computed(() => /town|hideout/i.test(campaignLive.zone));
export const stepReady = computed(
  () => !!(currentStep.value || currentRespec.value) && inTown.value,
);
const stage = computed(() =>
  stageId(currentStep.value?.min, currentRespec.value?.atLevel),
);
export const checkSnooze = () => (checkedAt.value = Date.now());
export const stepSnoozed = computed(() =>
  isSnoozed(choices.value, stage.value, checkedAt.value),
);
export function snoozeStep(): void {
  stepPushed.value = false;
  checkSnooze();
  save({ snoozed: snooze(stage.value, checkedAt.value) });
}

/** Volta às escolhas de antes, mesmo que a build em uso já seja outra. */
function undoable(what: "step" | "skip", change: () => void) {
  const before = stored.value;
  change();
  offerUndo(what, () => (stored.value = before));
}

export function finishStep(): void {
  undoable("step", () =>
    save({
      done: currentStep.value?.min ?? choices.value.done,
      respec: currentRespec.value?.atLevel ?? choices.value.respec,
    }),
  );
}
export function skipChange(id: string): void {
  undoable("skip", () => save({ skipped: [...choices.value.skipped, id] }));
}

/**
 * Ligado uma vez, com o overlay. Avisa na primeira cidade depois de mudar de etapa; o respec
 * também avisa na hora em que o personagem chega ao nível, porque muda o próximo ponto gasto.
 */
export function watchBuildSteps(): void {
  const { t } = useExtI18n();

  if (AppConfig().readClientLog) {
    fetchCurrentCharacter()
      .then((res) => {
        if (res.isOk() && res.value.ok && res.value.enabled) {
          loggedLevel.value = res.value.character;
        }
      })
      .catch(() => undefined);
  }

  watch(
    plan,
    async (value) => {
      if (!value || passiveTree.value || !respecLevels(value).length) {
        return;
      }

      passiveTree.value = (await loadPassiveTree()).unwrapOr(null);
    },
    { immediate: true },
  );
  let toasted = "";
  watch(
    [() => currentRespec.value?.atLevel, () => campaignLive.charLevel],
    ([atLevel, level]) => {
      const respec = `${key.value}|${atLevel}`;

      if (!atLevel || level !== atLevel || toasted === respec) {
        return;
      }

      toasted = respec;

      // Na cidade, o cartão com os detalhes já aparece.
      if (inTown.value) {
        return;
      }

      showToast({
        severity: "info",
        summary: t("build_step.respec.toast", { level: atLevel }),
        detail: t("build_step.respec.toast_detail"),
        life: TOAST_MS,
      });
    },
    { immediate: true },
  );

  let timer: ReturnType<typeof setTimeout> | undefined;
  watch(
    [stepReady, key, stage],
    ([ready]) => {
      awaitingBuildFile.value = ready;

      if (!ready) {
        stepPushed.value = false;
        return;
      }

      checkSnooze();

      if (!shouldAnnounce(choices.value, stage.value, checkedAt.value)) {
        return;
      }

      save({ announced: stage.value });
      stepPushed.value = true;
      clearTimeout(timer);
      timer = setTimeout(() => (stepPushed.value = false), PUSH_MS);
    },
    { immediate: true },
  );
}
