import { afterEach, describe, expect, it } from "vitest";
import {
  gameWidgetsHidden,
  isHiddenInGame,
  toggleGameWidgets,
} from "./game-widgets";

afterEach(() => (gameWidgetsHidden.value = false));

describe("esconder os widgets do jogo", () => {
  it("esconde e volta a mostrar a cada aperto", () => {
    expect(isHiddenInGame("experience-tracker")).toBe(false);
    toggleGameWidgets();
    expect(isHiddenInGame("experience-tracker")).toBe(true);
    toggleGameWidgets();
    expect(isHiddenInGame("experience-tracker")).toBe(false);
  });

  it("não esconde o que o jogador abre por tecla", () => {
    toggleGameWidgets();
    expect(isHiddenInGame("price-check")).toBe(false);
    expect(isHiddenInGame("item-check")).toBe(false);
  });
});
