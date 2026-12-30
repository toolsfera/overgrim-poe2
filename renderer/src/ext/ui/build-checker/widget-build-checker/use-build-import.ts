import { computed, ref, watch } from "vue";
import { saveConfig } from "../../../adapters/ee2/config";
import { downloadBuildCode } from "../../../adapters/host/build-link-client";
import { trashBuildFile } from "../../../adapters/host/build-files-client";
import { detectBuildSource } from "../../../core/pob/build-source";
import { decodePobCode } from "../../../core/pob/decode-pob-code";
import { useExtI18n } from "../../i18n";
import { offerUndo } from "../../toast/toast-store";
import type { BuildCheckerWidget } from "../widget";
import type { BuildAnalysisState } from "./use-build-analysis";

/**
 * De onde a build vem: arquivo escolhido, texto ou link colado. Ao ser chamado, já baixa de novo o
 * link salvo, por isso entra depois dos `watch` que dependem dessas escolhas.
 */
export function useBuildImport(
  props: { readonly config: BuildCheckerWidget },
  state: BuildAnalysisState,
) {
  const {
    errors,
    busy,
    pastedXml,
    pastedPlan,
    doneReading,
    finishRestore,
    fileError,
    refreshLists,
    analyze,
    inBackground,
  } = state;
  const { t } = useExtI18n();
  const code = ref("");

  function choose(key: "pobFile" | "planFile", event: Event) {
    const { value } = event.target as HTMLSelectElement;
    props.config[key] = value || null;

    if (key === "pobFile") {
      pastedXml.value = null;
      props.config.pobLink = null;
    } else {
      pastedPlan.value = null;
    }

    inBackground(analyze());
  }

  // Apagar pede confirmação na própria janela e manda para a lixeira (dá para restaurar).
  const trashAsk = ref<string | null>(null);

  async function trashPob() {
    const file = trashAsk.value;
    trashAsk.value = null;

    if (!file) {
      return;
    }

    busy.value = true;
    const result = await trashBuildFile("pob", file);
    busy.value = false;

    if (result.isErr()) {
      errors.value = [fileError(result.error)];
      return;
    }

    if (props.config.pobFile === file) {
      props.config.pobFile = null;
    }

    await refreshLists();
  }

  function clearPasted() {
    const [xml, plan] = [pastedXml.value, pastedPlan.value];
    const { pobLink } = props.config;
    pastedXml.value = null;
    pastedPlan.value = null;
    props.config.pobLink = null;
    inBackground(analyze());
    offerUndo("build", () => {
      pastedXml.value = xml;
      pastedPlan.value = plan;
      props.config.pobLink = pobLink;
      inBackground(analyze());
    });
  }

  async function usePobCode(text: string): Promise<boolean> {
    const decoded = await decodePobCode(text);

    if (decoded.isErr()) {
      errors.value = [t("build_checker.source.bad_code")];
      return false;
    }

    pastedXml.value = decoded.value;
    return true;
  }

  async function loadLink(url: string): Promise<boolean> {
    busy.value = true;
    const downloaded = await downloadBuildCode(url);
    busy.value = false;

    if (downloaded.isErr()) {
      errors.value = [
        /^HTTP 4(?:00|04|10)$/.test(downloaded.error)
          ? t("build_checker.source.not_found")
          : t("build_checker.source.download_failed", {
              detail: downloaded.error,
            }),
      ];
      return false;
    }

    return await usePobCode(downloaded.value);
  }

  /** O motivo fica junto do campo e some quando a pessoa muda o texto. */
  const codeError = ref("");
  watch(code, () => {
    codeError.value = "";
  });

  /** Página de guia não traz a build: a ajuda aparece ao colar, sem esperar o clique. */
  const guideSite = computed(() => {
    const source = detectBuildSource(code.value);
    return source.kind === "guide-page" ? source.site : null;
  });

  /** Um campo só: link de build, código do PoB, XML ou o `.build` do jogo. */
  async function loadCode() {
    const source = detectBuildSource(code.value);
    errors.value = [];
    codeError.value = "";

    switch (source.kind) {
      case "guide-page":
        return;
      case "unknown":
        codeError.value = t("build_checker.source.unknown");
        return;
      case "plan":
        pastedPlan.value = source.json;
        break;
      case "xml":
        pastedXml.value = source.xml;
        props.config.pobLink = null;
        break;
      case "code":
        if (!(await usePobCode(source.code))) {
          [codeError.value, errors.value] = [errors.value.join(" "), []];
          return;
        }

        props.config.pobLink = null;
        break;
      case "link":
        if (!(await loadLink(source.url))) {
          [codeError.value, errors.value] = [errors.value.join(" "), []];
          return;
        }

        props.config.pobLink = source.url;
        break;
    }

    saveConfig();
    code.value = "";
    await analyze();
  }

  /** O link colado volta sozinho ao abrir o app, já com a versão mais nova da build. */
  async function restoreLink() {
    const link = props.config.pobLink;

    if (!link || pastedXml.value) {
      return;
    }

    const loaded = await loadLink(link);
    finishRestore();

    if (loaded) {
      await analyze();
    } else if (!busy.value) {
      doneReading();
    }
  }

  inBackground(restoreLink());

  return {
    code,
    codeError,
    guideSite,
    loadCode,
    loadLink,
    choose,
    trashAsk,
    trashPob,
    clearPasted,
  };
}
