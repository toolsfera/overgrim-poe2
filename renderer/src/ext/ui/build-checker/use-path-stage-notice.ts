import { watch } from "vue";
import { useExtI18n } from "../i18n";
import { campaignLive } from "../reference/campaign-live";
import { showToast } from "../toast/toast-store";
import { useBuildPath } from "./build-path-store";

/** Quem segue um modelo recebe um aviso ao subir para a etapa seguinte do caminho. */
export function usePathStageNotice(): void {
  const { t } = useExtI18n();
  const { path, liveStage, following, guide } = useBuildPath();
  watch(
    () => ({
      stage: liveStage.value,
      path: path.value,
      character: campaignLive.charName,
    }),
    (now, before) => {
      if (
        !following.value ||
        now.stage === undefined ||
        before.stage === undefined ||
        now.stage <= before.stage ||
        // Outro modelo ou personagem: a etapa mudou sem ninguém subir de nível.
        now.path !== before.path ||
        now.character !== before.character
      ) {
        return;
      }

      showToast({
        summary: t("build_path.notice", {
          level: campaignLive.charLevel,
          name: guide.value?.name ?? "",
        }),
        detail: t("build_path.notice_detail"),
      });
    },
  );
}
