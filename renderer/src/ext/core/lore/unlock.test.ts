import { describe, expect, it } from "vitest";
import type { CampaignArea } from "../reference/areas";
import type { LoreCharacter } from "./lore";
import {
  ALL_PROGRESS,
  charactersAt,
  furtherArea,
  isActOpen,
  isCharacterOpen,
  NO_PROGRESS,
  progressAt,
  progressThroughAct,
} from "./unlock";

const area = (id: string, act: number, alias: string[] = []): CampaignArea => ({
  id,
  name: id,
  act,
  level: 1,
  town: false,
  waypoint: false,
  alias,
});

const AREAS = [
  area("G1_town", 1),
  area("G1_1", 1),
  area("G1_15", 1),
  area("G2_town", 2),
  area("G2_3", 2, ["G2_3a", "G2_3s"]),
];

const person = (id: string, act: number, at?: string): LoreCharacter => ({
  id,
  name: id,
  act,
  kind: "boss",
  ...(at ? { area: at } : {}),
  role: { en: "" },
  summary: { en: "" },
  wiki: "https://www.poe2wiki.net/wiki/X",
  image: "",
  status: "draft",
});

describe("história sem spoiler", () => {
  it("o progresso vem da área, aceitando variantes em minúsculas", () => {
    expect(progressAt(AREAS, "g2_3a")).toEqual({ act: 2, index: 4 });
    expect(progressAt(AREAS, "hideout_x")).toEqual(NO_PROGRESS);
    expect(progressAt(AREAS, undefined)).toEqual(NO_PROGRESS);
    expect(progressThroughAct(AREAS, 1)).toEqual({ act: 1, index: 2 });
  });

  it("guarda só a área mais adiantada", () => {
    expect(furtherArea(AREAS, undefined, "G1_1")).toBe("G1_1");
    expect(furtherArea(AREAS, "G2_town", "G1_1")).toBe("G2_town");
    expect(furtherArea(AREAS, "G1_1", "g2_3a")).toBe("g2_3a");
  });

  it("chefe abre quando o personagem chega na área dele", () => {
    const geonor = person("geonor", 1, "G1_15");
    expect(isCharacterOpen(AREAS, geonor, progressAt(AREAS, "G1_1"))).toBe(
      false,
    );
    expect(isCharacterOpen(AREAS, geonor, progressAt(AREAS, "G1_15"))).toBe(
      true,
    );
    expect(isCharacterOpen(AREAS, geonor, progressAt(AREAS, "G2_town"))).toBe(
      true,
    );
    expect(isCharacterOpen(AREAS, geonor, ALL_PROGRESS)).toBe(true);
  });

  it("sem área, abre com o ato; o ato 1 está sempre aberto", () => {
    expect(isActOpen(1, NO_PROGRESS)).toBe(true);
    expect(isActOpen(2, NO_PROGRESS)).toBe(false);
    expect(isCharacterOpen(AREAS, person("a", 1), NO_PROGRESS)).toBe(true);
    expect(isCharacterOpen(AREAS, person("b", 2), NO_PROGRESS)).toBe(false);
    expect(
      isCharacterOpen(AREAS, person("b", 2), progressAt(AREAS, "G2_town")),
    ).toBe(true);
  });

  it("lista quem tem história na área atual", () => {
    const list = [person("j", 2, "G2_3"), person("g", 1, "G1_15")];
    expect(charactersAt(AREAS, list, "g2_3s").map((c) => c.id)).toEqual(["j"]);
    expect(charactersAt(AREAS, list, "nowhere")).toEqual([]);
  });
});
