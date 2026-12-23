/**
 * Janela própria de configurações: a bandeja abre `index.html?mode=settings` numa janela
 * comum quando o jogo está fechado. Nesse modo o renderer age como fora do overlay
 * (sempre ativo) e mostra só a tela de configurações. Código puro, sem dependências.
 */
export const SETTINGS_WINDOW_QUERY = "mode=settings";

export function isSettingsWindowSearch(search: string): boolean {
  return new URLSearchParams(search).get("mode") === "settings";
}
