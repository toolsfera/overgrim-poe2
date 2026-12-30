import type { Ref } from "vue";
import type { GameButton, useGameButtons } from "../hud/game-button";
import { useExtI18n } from "../i18n";
import { isSwapPending, type SwapMark } from "./gem-swaps-store";

/** A dica e as cores dos botões que ficam por cima da janela durante o jogo. */
export function useGemButtonLook(options: {
  root: Readonly<Ref<HTMLElement | null>>;
  colors: ReturnType<typeof useGameButtons>["colors"];
  off: Readonly<Ref<boolean>>;
}) {
  const { root, colors, off } = options;
  const { t } = useExtI18n();

  const isSwapAct = (act: string) => act.startsWith("{");
  const waits = (act: string) =>
    isSwapAct(act) && isSwapPending(JSON.parse(act) as SwapMark);

  function buttonTitle(button: GameButton) {
    if (button.act.startsWith("alert:")) {
      return button.act.slice(6);
    }

    // O botão por cima da linha esconde a dica dela: o motivo do alerta vai nele.
    if (button.over) {
      return (
        root.value?.querySelector<HTMLElement>(
          `[data-hud-act="${CSS.escape(button.act)}"]`,
        )?.dataset.alert ?? ""
      );
    }

    if (button.act === "corner") {
      return t(off.value ? "hud.show_in_game" : "hud.hide_in_game");
    }

    return t(waits(button.act) ? "undo.button" : "build_checker.gems.swapped");
  }

  function buttonStyle(act: string) {
    const currentColors = colors.value;

    if (!currentColors) {
      return undefined;
    }

    // O olho não tem caixa; marcar e desfazer têm, com o fundo da skin.
    if (act === "corner") {
      return { color: currentColors.gold };
    }

    return {
      color: waits(act) ? currentColors.gold : currentColors.done,
      borderColor: currentColors.line,
      background: currentColors.background,
    };
  }

  return { waits, buttonTitle, buttonStyle };
}
