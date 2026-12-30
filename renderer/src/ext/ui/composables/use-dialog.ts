import { onScopeDispose, watch } from "vue";
import { Host } from "../../adapters/ee2/ipc";

/** Os diálogos abertos, do primeiro ao que está por cima. */
const opened: Array<() => void> = [];
let listening = false;

function tellMain(): void {
  // A janela própria de configurações recebe o Esc direto na página.
  if (!Host.isElectron || Host.isSettingsWindow) {
    return;
  }

  if (!listening) {
    listening = true;
    Host.onEvent("MAIN->OVERLAY::close-dialog", closeTopDialog);
  }

  Host.sendEvent({
    name: "OVERLAY->MAIN::dialog-open",
    payload: { open: opened.length > 0 },
  });
}

/** Fecha só o diálogo de cima; os de baixo e o overlay continuam. */
export function closeTopDialog(): void {
  opened[opened.length - 1]?.();
}

/**
 * Com o diálogo aberto, Esc e a tecla do overlay fecham só ele, sem voltar ao jogo. Quem lê as
 * teclas é o processo principal (OverlayWindow.ts), por isso ele precisa saber que há um aberto.
 */
export function useDialog(isOpen: () => boolean, close: () => void): void {
  const remove = () => {
    const index = opened.indexOf(close);

    if (index < 0) {
      return;
    }

    opened.splice(index, 1);
    tellMain();
  };
  watch(
    isOpen,
    (open) => {
      if (!open) {
        return remove();
      }

      if (opened.includes(close)) {
        return;
      }

      opened.push(close);
      tellMain();
    },
    { immediate: true },
  );
  onScopeDispose(remove);
}
