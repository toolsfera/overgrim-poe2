import { computed, shallowRef } from "vue";
import { loadBuildPaths } from "../../adapters/ext-data/load-build-paths";
import {
  stageIndexAt,
  type BuildPath,
} from "../../core/build-plan/build-paths";
import { useModGuide } from "./mod-guide";
import { campaignLive } from "../reference/campaign-live";
import { selectedBuild, selectedPlan } from "./selected-build";

/** Os caminhos são fixos: carregam uma vez para todas as janelas. */
const paths = shallowRef<Record<string, BuildPath>>({});
let started = false;

/** O caminho do modelo escolhido e a etapa do nível lido do jogo (`undefined` sem nível). */
export function useBuildPath() {
  if (!started) {
    started = true;
    loadBuildPaths()
      .then((r) => (paths.value = r.unwrapOr({})))
      .catch(() => (started = false));
  }
  const { templateId, guide } = useModGuide(() => undefined);
  const path = computed<BuildPath | undefined>(
    () => paths.value[templateId.value],
  );
  const liveStage = computed(() =>
    path.value && campaignLive.charLevel
      ? stageIndexAt(path.value.stages, campaignLive.charLevel)
      : undefined,
  );
  /** Só com o modelo valendo: a build e o guia escolhido vêm na frente. */
  const following = computed(
    () => !selectedBuild.value && !selectedPlan.value && !!path.value,
  );
  return { path, liveStage, following, guide };
}
