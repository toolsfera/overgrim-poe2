import { defineComponent, onUnmounted } from "vue";
import { MainProcess } from "../../adapters/ee2/ipc";
import { BUILD_SEARCH_TARGET } from "../../adapters/host/build-search-hotkey";
import { CRAFT_LOG_TARGET } from "../../adapters/host/craft-log-hotkey";
import { HIDE_WIDGETS_TARGET } from "../../adapters/host/hide-widgets-hotkey";
import { LOOKUP_EVENT_TARGET } from "../../adapters/host/lookup-hotkey";
import { WORN_ITEM_TARGET } from "../../adapters/host/worn-item-hotkey";
import { XP_EDIT_TARGET } from "../../adapters/host/xp-edit-hotkey";
import { noteItemPlace } from "../build-checker/item-place-store";
import { usePathStageNotice } from "../build-checker/use-path-stage-notice";
import { captureWornItem } from "../build-checker/worn-gear-store";
import { useExtI18n } from "../i18n";
import { captureCraftItem } from "../craft-log/craft-log-store";
import { toggleGameWidgets } from "../hud/game-widgets";
import { searchForBuild } from "../search/search-for-build";
import { useLeaveOverlay } from "../composables/use-leave-overlay";
import { xpEditing } from "../leveling/xp-edit-store";
import { watchStoreContext } from "../stores/store-context";
import { useOpenWidget } from "../composables/use-open-widget";
import { noteFirstStep } from "../welcome/first-steps-store";
import { lookupState } from "./lookup-store";

/**
 * Componente sem tela, montado uma vez no overlay ([ext] em OverlayWindow.vue):
 * alimenta o "Antes e depois", esconde os widgets do jogo pelo atalho, e o atalho da busca
 * geral abre (ou cria) a janela "Consulta" e foca a caixa.
 */
export default defineComponent({
  name: "ExtOverlayHooks",
  setup() {
    const openWidget = useOpenWidget();
    const { t } = useExtI18n();
    useLeaveOverlay(() => (xpEditing.value = false));
    usePathStageNotice();
    watchStoreContext();
    const controller = MainProcess.onEvent(
      "MAIN->CLIENT::widget-action",
      (event) => {
        if (event.target === HIDE_WIDGETS_TARGET) {
          return toggleGameWidgets();
        }

        if (event.target === XP_EDIT_TARGET) {
          xpEditing.value = true;
          return;
        }

        if (event.target === BUILD_SEARCH_TARGET) {
          return searchForBuild(t).catch(() => undefined);
        }

        if (event.target !== LOOKUP_EVENT_TARGET) {
          return;
        }

        openWidget?.("ext-lookup");
        lookupState.focusTick++;
      },
    );
    // Todo item copiado pelos atalhos do app alimenta o "Antes e depois".
    const items = MainProcess.onEvent("MAIN->CLIENT::item-text", (event) => {
      if (event.target === "price-check") {
        noteFirstStep("price");
      }

      noteItemPlace(event);

      if (event.target === WORN_ITEM_TARGET) {
        captureWornItem(event.clipboard, t);
      }
      // A janela "Antes e depois" guarda o próprio item, para saber se abre.
      else if (event.target !== CRAFT_LOG_TARGET) {
        captureCraftItem(event.clipboard);
      }
    });
    onUnmounted(() => {
      controller.abort();
      items.abort();
    });
    return () => null;
  },
});
