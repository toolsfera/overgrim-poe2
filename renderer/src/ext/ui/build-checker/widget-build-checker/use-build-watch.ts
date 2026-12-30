import { computed, onBeforeUnmount, watch, type Ref } from "vue";
import type { BuildFileEntry, BuildFileKind } from "@ipc/ext/build-files";
import { Host } from "../../../adapters/ee2/ipc";
import type { WidgetManager } from "../../../adapters/ee2/overlay";
import { listBuildFiles } from "../../../adapters/host/build-files-client";
import type { BuildAnalysis } from "../../../core/build-checker/analyze-build";
import { activeDockId, isWidgetDocked } from "../../dock/dock-store";
import { logOn } from "../../missing/game-log";
import { pobStatus, refreshPobStatus } from "../pob-app-store";
import {
  awaitingBuildFile,
  buildBusy,
  registerBuildRefresh,
} from "../selected-build";
import { GEM_STEPS_TYPE } from "../use-pinned-gems";
import type { BuildCheckerWidget } from "../widget";
import type { BuildAnalysisState } from "./use-build-analysis";

/** O que relê a build sem a pessoa pedir: pastas mudando, volta ao jogo e pedidos de outras janelas. */
export function useBuildWatch(
  props: { readonly config: BuildCheckerWidget },
  wm: WidgetManager,
  analysis: Ref<BuildAnalysis | null>,
  state: BuildAnalysisState,
  refreshLive: () => Promise<void>,
  loadLink: (url: string) => Promise<boolean>,
) {
  const {
    errors,
    busy,
    pobFiles,
    planFiles,
    pobFolder,
    pastedXml,
    doneReading,
    refreshLists,
    analyze,
    inBackground,
  } = state;

  // Com a janela aberta (inclusive como aba do dock), confere as pastas a cada poucos
  // segundos: salvar no PoB já põe o arquivo na lista e reanalisa a build escolhida.
  const POLL_MS = 4000;
  let pollTimer: ReturnType<typeof setInterval> | undefined;

  function filesKey(files: BuildFileEntry[]): string {
    return files.map((file) => `${file.file}@${file.modifiedMs}`).join("|");
  }

  async function pollFiles() {
    if (busy.value) {
      return;
    }

    const lists: Array<[BuildFileKind, typeof pobFiles, string | null]> = [
      ["pob", pobFiles, props.config.pobFile],
      ["plan", planFiles, props.config.planFile],
    ];
    let selectedChanged = false;

    for (const [kind, target, selected] of lists) {
      const result = await listBuildFiles(kind);

      if (!result.isOk()) {
        continue;
      }

      const files = result.value.files;

      if (filesKey(files) === filesKey(target.value)) {
        continue;
      }

      const stamp = (list: BuildFileEntry[]) =>
        list.find((entry) => entry.file === selected)?.modifiedMs;

      if (selected && stamp(files) !== stamp(target.value)) {
        selectedChanged = true;
      }

      target.value = files;

      if (kind === "pob") {
        pobFolder.value = result.value.folder;
      }
    }

    if (selectedChanged && !busy.value) {
      await analyze();
    }

    await refreshPobStatus();
  }

  function startPolling() {
    stopPolling();
    pollTimer = setInterval(() => inBackground(pollFiles()), POLL_MS);
  }

  function stopPolling() {
    clearInterval(pollTimer);
    pollTimer = undefined;
  }

  onBeforeUnmount(stopPolling);

  // Com o PoB aberto ou as gemas fixas na tela, a build salva entra sozinha, mesmo com
  // esta janela fechada.
  const watching = computed(
    () =>
      awaitingBuildFile.value ||
      pobStatus.value?.running === true ||
      wm.widgets.value.some(
        (widget) =>
          widget.wmType === GEM_STEPS_TYPE && widget.wmWants === "show",
      ),
  );
  // Pedido de outra tela para ler a build de novo; a de um link é baixada outra vez.
  onBeforeUnmount(
    registerBuildRefresh(async () => {
      try {
        const link = props.config.pobLink;

        if (link && pastedXml.value) {
          await loadLink(link);
        }

        await refreshLists();
        await refreshPobStatus();
      } catch (error) {
        busy.value = false;
        doneReading();
        errors.value = [String(error)];
        throw error;
      }
    }),
  );
  // De volta ao jogo vindo de outro programa: confere os arquivos na hora, e só refaz a conta
  // se a build ou o guia mudou.
  let away = false;
  const focusSub = Host.onEvent(
    "MAIN->OVERLAY::focus-change",
    ({ game, overlay }) => {
      const back = away && (game || overlay);
      away = !game && !overlay;

      if (!back) {
        return;
      }

      inBackground(pollFiles());

      if (logOn.value) {
        inBackground(refreshLive());
      }
    },
  );
  onBeforeUnmount(() => focusSub.abort());
  watch(busy, (value) => (buildBusy.value = value), { immediate: true });

  // Só roda polling quando a aba está realmente visível (não quando inativa no dock) ou observando PoB/gemas.
  const isEffectivelyVisible = computed(() => {
    if (props.config.wmWants !== "show") {
      return false;
    }

    if (!isWidgetDocked(props.config)) {
      return true;
    }

    return activeDockId.value === props.config.wmId;
  });
  watch(
    [isEffectivelyVisible, watching],
    ([vis, watchOn], prev) => {
      if (vis && !prev?.[0]) {
        inBackground(refreshLists());
        inBackground(refreshPobStatus());
      }

      if (vis || watchOn) {
        startPolling();
      } else {
        stopPolling();
      }

      // Fora de vista, a build ainda serve às outras janelas: lê uma vez.
      const { pobFile, planFile } = props.config;

      if (!vis && !analysis.value && !busy.value && (pobFile || planFile)) {
        inBackground(analyze());
      }
    },
    { immediate: true },
  );
}
