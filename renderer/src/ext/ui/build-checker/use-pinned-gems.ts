import { computed, inject } from "vue";
import type { WidgetManager } from "../../adapters/ee2/overlay";
import { isOffGame, OFF_GAME_FLAG } from "../hud/hud-mode";
import { useExtI18n } from "../i18n";
import { showToast } from "../toast/toast-store";
import { useOpenWidget } from "../composables/use-open-widget";

/** Lista de trocas de gemas que fica sobre o jogo com o overlay fechado. */
export const GEM_STEPS_TYPE = "ext-gem-steps";

/** Põe e tira a lista fixa de gemas. Fora do overlay (vitrine) não há onde fixar: `null`. */
export function usePinnedGems() {
  const wm = inject<WidgetManager | null>("wm", null);
  const openWidget = useOpenWidget();
  const { t } = useExtI18n();

  if (!wm || !openWidget) {
    return null;
  }

  const widget = computed(() =>
    wm.widgets.value.find(
      (widget) =>
        widget.wmType === GEM_STEPS_TYPE &&
        widget.wmWants === "show" &&
        !isOffGame(widget),
    ),
  );
  return {
    shown: computed(() => !!widget.value),
    toggle() {
      if (widget.value) {
        wm.hide(widget.value.wmId);
      } else {
        openWidget(GEM_STEPS_TYPE);

        for (const { wmType, wmId } of wm.widgets.value) {
          if (wmType === GEM_STEPS_TYPE) {
            wm.setFlag(wmId, OFF_GAME_FLAG, false);
          }
        }

        showToast({
          summary: t("build_checker.gems.pinned_name"),
          detail: t("build_checker.gems.pinned_behind"),
          life: 6000,
        });
      }
    },
  };
}
