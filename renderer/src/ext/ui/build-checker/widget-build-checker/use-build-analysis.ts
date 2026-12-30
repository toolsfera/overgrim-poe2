import { computed, onBeforeUnmount, ref, watch, type Ref } from "vue";
import type { BuildFileEntry, BuildFileKind } from "@ipc/ext/build-files";
import type { EngineBuild } from "@ipc/ext/pob-engine";
import { loadBuildCheckerRules } from "../../../adapters/ext-data/load-build-checker-rules";
import {
  listBuildFiles,
  readBuildFile,
  type BuildFilesClientError,
} from "../../../adapters/host/build-files-client";
import {
  analyzeBuild,
  type AnalysisError,
  type BuildAnalysis,
} from "../../../core/build-checker/analyze-build";
import type { EquipmentSlot } from "../../../core/build-checker/types";
import { parseBuildPlan } from "../../../core/build-plan/parse-build-plan";
import type { BuildPlan } from "../../../core/build-plan/types";
import { POB_SLOT, pobItemText } from "../../../core/pob/pob-item-text";
import { useExtI18n } from "../../i18n";
import { logOn } from "../../missing/game-log";
import { doneSwapsOf, undoSwap } from "../gem-swaps-store";
import {
  buildPending,
  selectedBuild,
  selectedBuildForEngine,
  selectedBuildKey,
  selectedPlan,
} from "../selected-build";
import type { BuildCheckerWidget } from "../widget";
import { undoWorn, wornGearOf } from "../worn-gear-store";

/** A leitura dos arquivos escolhidos e a análise deles, publicada para as outras janelas. */
export function useBuildAnalysis(
  props: { readonly config: BuildCheckerWidget },
  analysis: Ref<BuildAnalysis | null>,
  refreshLive: () => Promise<void>,
) {
  const { t } = useExtI18n();

  /** Na abertura, antes de saber se há build: nem a tela de quem começa, nem a de quem já tem. */
  const reading = ref(
    Boolean(
      props.config.pobFile || props.config.planFile || props.config.pobLink,
    ),
  );
  let restoring = Boolean(props.config.pobLink);
  watch(reading, (value) => (buildPending.value = value), {
    immediate: true,
    flush: "sync",
  });
  onBeforeUnmount(() => (buildPending.value = false));

  function doneReading() {
    if (!restoring) {
      reading.value = false;
    }
  }

  /** O link salvo já foi baixado (ou falhou): a leitura pode se dar por encerrada. */
  function finishRestore() {
    restoring = false;
  }

  const pobFiles = ref<BuildFileEntry[]>([]);
  const planFiles = ref<BuildFileEntry[]>([]);
  /** Pasta do PoB que o app leu; com a lista vazia, o aviso diz onde salvar. */
  const pobFolder = ref<string | null>(null);

  /** O XML de onde saiu a análise que está em `analysis`. */
  let analyzedXml: string | null = null;
  const engineBuildOf = ({ worn, swaps }: BuildAnalysis): EngineBuild | null =>
    analyzedXml === null
      ? null
      : {
          xml: analyzedXml,
          worn: worn.flatMap(({ item, clearsOffhand }) => {
            const text = pobItemText(item);
            return text
              ? [{ slot: POB_SLOT[item.slot], text, clearsOffhand }]
              : [];
          }),
          swaps: swaps.map(({ skill, put, take }) => ({
            skill,
            put: put?.name,
            take,
          })),
        };
  // A janela de qualidade do item usa a build escolhida aqui.
  watch(analysis, (value, previous) => {
    if (value || selectedBuild.value === previous) {
      selectedBuild.value = value;
      selectedBuildForEngine.value = value ? engineBuildOf(value) : null;
      selectedBuildKey.value = value ? buildKey.value : "";
    }
  });
  const errors = ref<string[]>([]);
  const busy = ref(false);
  /** XML vindo de um código colado; tem precedência sobre o arquivo até trocar a seleção. */
  const pastedXml = ref<string | null>(null);
  /** `.build` do jogo colado como texto; vale no lugar do arquivo escolhido. */
  const pastedPlan = ref<string | null>(null);
  /** De onde veio a build, para guardar as peças trocadas de cada uma. */
  const buildKey = computed(() => {
    if (pastedXml.value) {
      return props.config.pobLink ? `link:${props.config.pobLink}` : "code";
    }

    return props.config.pobFile ? `pob:${props.config.pobFile}` : "";
  });
  // Trocar uma peça pelo atalho ou marcar uma gema como trocada (ou desfazer) refaz a análise.
  watch(
    () =>
      JSON.stringify([wornGearOf(buildKey.value), doneSwapsOf(buildKey.value)]),
    () => {
      if (analysis.value) {
        inBackground(analyze());
      }
    },
  );
  watch(
    [() => props.config.pobFile, () => props.config.planFile, pastedXml],
    () => {
      if (selectedBuild.value === analysis.value) {
        selectedBuild.value = null;
      }
    },
    { flush: "sync" },
  );

  function fileError(error: BuildFilesClientError): string {
    return t(`build_checker.errors.${error.kind}`, error);
  }

  async function refreshLists() {
    busy.value = true;

    if (logOn.value) {
      await refreshLive();
    }

    const lists: Array<[BuildFileKind, typeof pobFiles]> = [
      ["pob", pobFiles],
      ["plan", planFiles],
    ];
    const failures: string[] = [];
    const { pobFile, planFile } = props.config;
    const chosen = { pob: pobFile, plan: planFile };

    for (const [kind, target] of lists) {
      const result = await listBuildFiles(kind);

      if (result.isOk()) {
        target.value = result.value.files;

        if (kind === "pob") {
          pobFolder.value = result.value.folder;
        }
      }
      // Quem não usa PoB não tem a pasta dele: só é erro com um arquivo de lá escolhido.
      else if (result.error.kind !== "folder-not-found" || chosen[kind]) {
        failures.push(fileError(result.error));
      } else if (kind === "pob") {
        pobFolder.value = result.error.folder;
      }
    }

    busy.value = false;
    errors.value = failures;
    await analyze();
  }

  /** O guia vale sozinho para os avisos de nível: não precisa de build para comparar. */
  let ownPlan: BuildPlan | null = null;

  function publishPlan(json: string | undefined) {
    const plan = json ? parseBuildPlan(json).unwrapOr(null) : null;

    if (plan || selectedPlan.value === ownPlan) {
      selectedPlan.value = plan;
    }

    ownPlan = plan;
  }

  let analysisRequest = 0;

  async function analyze() {
    const request = ++analysisRequest;
    const { pobFile, planFile } = props.config;
    busy.value = true;
    const failures: string[] = [];

    let planJson = pastedPlan.value ?? undefined;

    if (planJson === undefined && planFile) {
      const read = await readBuildFile("plan", planFile);

      if (read.isErr()) {
        failures.push(fileError(read.error));
      } else {
        planJson = read.value;
      }
    }

    if (request !== analysisRequest) {
      return;
    }

    publishPlan(planJson);

    if (!pastedXml.value && !pobFile) {
      analysis.value = null;

      // Sem falha aqui, fica na tela a da lista de arquivos.
      if (failures.length) {
        errors.value = failures;
      }

      busy.value = false;
      doneReading();
      return;
    }

    let xml = pastedXml.value;

    if (xml === null && pobFile) {
      const read = await readBuildFile("pob", pobFile);

      if (read.isErr()) {
        failures.push(fileError(read.error));
      } else {
        xml = read.value;
      }
    }

    const rules = await loadBuildCheckerRules();

    if (request !== analysisRequest) {
      return;
    }

    if (rules.isErr()) {
      failures.push(rules.error);
    }

    analysis.value = null;

    if (xml !== null && rules.isOk()) {
      const worn = wornGearOf(buildKey.value);
      analyzedXml = xml;
      analyzeBuild(xml, planJson, rules.value, worn, {
        swaps: doneSwapsOf(buildKey.value),
        savedAt: pastedXml.value
          ? undefined
          : pobFiles.value.find((file) => file.file === pobFile)?.modifiedMs,
      }).match(
        (value) => (analysis.value = value),
        (error: AnalysisError) =>
          failures.push(
            t("build_checker.errors.parse", { detail: error.detail }),
          ),
      );
    }

    errors.value = failures;
    busy.value = false;
    doneReading();
  }

  /** Para chamadas sem await (eventos, watch): uma falha inesperada vira mensagem. */
  function inBackground(task: Promise<void>) {
    task.catch((error: unknown) => {
      busy.value = false;
      reading.value = false;
      errors.value = [String(error)];
    });
  }

  return {
    reading,
    doneReading,
    finishRestore,
    pobFiles,
    planFiles,
    pobFolder,
    errors,
    busy,
    pastedXml,
    pastedPlan,
    fileError,
    refreshLists,
    analyze,
    inBackground,
    undoWorn: (slot: EquipmentSlot) => undoWorn(buildKey.value, slot),
    undoSwap: (time: number) => undoSwap(buildKey.value, time),
  };
}

export type BuildAnalysisState = ReturnType<typeof useBuildAnalysis>;
