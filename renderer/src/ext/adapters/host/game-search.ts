import { MainProcess } from "@/web/background/IPC";

/**
 * Cola o texto na caixa de busca aberta no jogo (stash, vendedor), pela mesma
 * ação do widget de busca da stash do EE2.
 */
export function pasteInGameSearch(text: string): void {
  MainProcess.sendEvent({
    name: "CLIENT->MAIN::user-action",
    payload: { action: "stash-search", text },
  });
}
