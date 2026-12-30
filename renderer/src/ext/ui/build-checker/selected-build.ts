import { shallowRef } from "vue";
import type { EngineBuild } from "@ipc/ext/pob-engine";
import type { BuildAnalysis } from "../../core/build-checker/analyze-build";
import type { BuildPlan } from "../../core/build-plan/types";

/**
 * Última build analisada no verificador, para outras telas (janela de qualidade do
 * item) saberem o que falta nela. Vive só enquanto a página do overlay está aberta.
 */
export const selectedBuild = shallowRef<BuildAnalysis | null>(null);
/** O arquivo dela como o PoB gravou e as peças trocadas depois, para o motor do PoB instalado. */
export const selectedBuildForEngine = shallowRef<EngineBuild | null>(null);
/** O guia escolhido no verificador, com ou sem uma build para comparar. */
export const selectedPlan = shallowRef<BuildPlan | null>(null);
/** De onde ela veio (`pob:arquivo`, `link:url`), para guardar as peças trocadas. */
export const selectedBuildKey = shallowRef("");
/** Outra tela espera a build ser salva no PoB: os arquivos são conferidos mesmo com a janela fechada. */
export const awaitingBuildFile = shallowRef(false);
let refreshBuild: (() => Promise<void>) | undefined;

/** O Verificador relê e publica a análise também quando outra janela pede. */
export function registerBuildRefresh(refresh: () => Promise<void>): () => void {
  refreshBuild = refresh;
  return () => {
    if (refreshBuild === refresh) {
      refreshBuild = undefined;
    }
  };
}

export async function refreshSelectedBuild(): Promise<void> {
  await refreshBuild?.();
}

export const buildBusy = shallowRef(false);
/** Há uma build ou um guia escolhidos e a primeira leitura ainda não acabou: não dá para dizer que falta. */
export const buildPending = shallowRef(false);
