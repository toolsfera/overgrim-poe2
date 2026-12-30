import type { Ref } from "vue";
import { watchAppNotices } from "../app-notices/app-notices-store";
import { noticeTitle, watchGameData } from "../game-data/game-data-store";
import { localize, useExtI18n } from "../i18n";
import { showToast } from "../toast/toast-store";
import { overlayOpenedByHotkey } from "./dock-store";

/** Avisos do projeto e dos dados do jogo: com o painel na tela, a faixa dele já diz; sem ele, vão para o canto. */
export function useDockNotices(tabs: Readonly<Ref<readonly unknown[]>>): void {
  const { t, locale } = useExtI18n();

  watchAppNotices(
    () => overlayOpenedByHotkey.value,
    (notice) => {
      if (tabs.value.length) {
        return;
      }

      showToast({
        severity: notice.level === "info" ? "info" : "warn",
        summary: localize(notice.title, locale.value),
        detail: localize(notice.text, locale.value),
        life: 8000,
      });
    },
  );

  watchGameData(
    () => overlayOpenedByHotkey.value,
    (notice) => {
      // Com o painel na tela, a faixa dele já diz. O que só informa não interrompe ninguém.
      if (tabs.value.length || notice.kind === "updated") {
        return;
      }

      showToast({
        severity:
          notice.kind === "behind" || notice.kind === "app" ? "warn" : "info",
        summary: noticeTitle(notice, t),
        detail: t(`game_data.${notice.kind}.text`),
        life: 8000,
      });
    },
  );
}
