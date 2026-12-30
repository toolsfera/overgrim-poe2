/**
 * [ext] atalhos que o próprio jogo usa (Ctrl+F é a busca do baú/inventário). O
 * main se recusa a registrá-los; o campo de atalho avisa antes de salvar.
 */
export const GAME_RESERVED_HOTKEYS: readonly string[] = [
  "Ctrl + C",
  "Ctrl + V",
  "Ctrl + A",
  "Ctrl + F",
  "Ctrl + Enter",
  "Home",
  "Delete",
  "Enter",
  "ArrowUp",
  "ArrowRight",
  "ArrowLeft",
];

export function isGameReservedHotkey(hotkey: string | null): boolean {
  return hotkey != null && GAME_RESERVED_HOTKEYS.includes(hotkey);
}
