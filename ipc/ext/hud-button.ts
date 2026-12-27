/**
 * Janelinhas dos botões que ficam no jogo (`window.open` do overlay): uma por widget, com este começo
 * de nome e o do widget depois.
 */
export const HUD_BUTTON_WINDOW = "ext-hud-button";
export const hudButtonWindow = (widget: string) =>
  `${HUD_BUTTON_WINDOW}:${widget}`;
export const isHudButtonWindow = (frameName: string) =>
  frameName.startsWith(`${HUD_BUTTON_WINDOW}:`);
