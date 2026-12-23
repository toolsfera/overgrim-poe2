import { describe, expect, it } from "vitest";
import { currentLeague } from "./current-league";

describe("liga de quem ainda não escolheu", () => {
  it("é a temporária comum, em qualquer ordem da lista", () => {
    const league = "Conquerors of Wraeclast";
    const now = [league, `HC ${league}`, "Standard", "Hardcore"];
    expect(currentLeague(now)).toBe(league);
    expect(currentLeague([...now].reverse())).toBe(league);
    expect(currentLeague([`SSF ${league}`, `HC SSF ${league}`, ...now])).toBe(
      league,
    );
  });
  it("entre ligas é a Standard", () => {
    expect(currentLeague(["Hardcore", "Standard"])).toBe("Standard");
    expect(currentLeague([])).toBeUndefined();
  });
});
