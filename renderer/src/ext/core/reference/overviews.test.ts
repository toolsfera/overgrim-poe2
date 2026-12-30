import { describe, expect, it } from "vitest";
import type { CampaignData } from "./areas";
import { campaignOverview } from "./campaign-overview";
import { mapIdLabel, parseMapNames } from "./map-names";
import { newMapSession, type MapSession } from "./map-session";
import { sessionOverview } from "./session-overview";

const area = (id: string, act: number, level: number, town = false) => ({
  id,
  name: id,
  act,
  level,
  town,
  waypoint: false,
  alias: [],
});
const data: CampaignData = {
  areas: [
    area("a1", 1, 2),
    area("a2", 1, 9),
    area("t2", 2, 30, true),
    area("b1", 2, 16),
    area("b2", 2, 20),
  ],
  rewards: [
    {
      area: "b1",
      quest: "S",
      stats: ["+30 to Spirit"],
      options: [],
      points: 0,
    },
    { area: "a1", quest: "P", stats: ["x"], options: [], points: 2 },
    {
      area: "a2",
      quest: "Q",
      stats: ["+40 to Spirit"],
      options: [],
      points: 0,
    },
    { area: "b2", quest: "R", stats: ["x"], options: [], points: 2 },
  ],
};

describe("campaignOverview", () => {
  it("soma o que foi pego e lista o que ficou para trás na ordem do jogo", () => {
    const view = campaignOverview(data, new Set(["a1:P"]), "B2");
    expect(view.rewards).toEqual({ done: 1, total: 4 });
    expect(view.points).toEqual({ done: 2, total: 4 });
    expect(view.spirit).toEqual({ done: 0, total: 70 });
    expect(view.byAct.get(1)).toEqual({ done: 1, total: 2 });
    expect(view.behind.map((right) => right.reward.quest)).toEqual(["Q", "S"]);
  });

  it("na cidade só os atos anteriores contam, e sem área nada ficou para trás", () => {
    const quests = (zone: string) =>
      campaignOverview(data, new Set(), zone).behind.map(
        (right) => right.reward.quest,
      );
    expect(quests("t2")).toEqual(["P", "Q"]);
    expect(quests("")).toEqual([]);
  });
});

describe("sessionOverview", () => {
  const session = (over: Partial<MapSession>): MapSession => ({
    ...newMapSession(0, "divine", "Eu"),
    segment: null,
    ...over,
  });
  const visit = (id: number, name: string, duration: number, deaths = 0) => ({
    id,
    instance: null,
    area: name,
    duration,
    deaths,
    outcome: id === 1 ? ("completed" as const) : ("pending" as const),
  });

  it("junta as sessões e separa o lucro por moeda", () => {
    const view = sessionOverview([
      session({
        duration: 3_600_000,
        maps: [visit(1, "mapa", 600_000), visit(2, "mapb", 300_000, 1)],
        deaths: 1,
        loot: 5,
        cost: 1,
      }),
      session({ duration: 3_600_000, maps: [visit(1, "mapa", 1_200_000)] }),
      session({ duration: 1_800_000, currency: "exalted", cost: 10 }),
    ]);
    expect(view).toMatchObject({
      sessions: 3,
      duration: 9_000_000,
      maps: 3,
      completed: 2,
      deaths: 1,
      averageMap: 700_000,
    });
    expect(view.money).toEqual([
      { currency: "divine", net: 4, perHour: 4 },
      { currency: "exalted", net: -10, perHour: -20 },
    ]);
    expect(view.byMap[0]).toEqual({
      area: "mapa",
      visits: 2,
      average: 900_000,
      deaths: 0,
    });
  });

  it("sem sessão não divide por zero", () => {
    expect(sessionOverview([])).toMatchObject({
      averageMap: 0,
      mapsPerHour: 0,
      inMaps: 0,
      money: [],
    });
  });
});

describe("nomes dos mapas", () => {
  it("lê a tabela e deixa legível o id que ela não tem", () => {
    const names = parseMapNames('{"mapx":{"en":"X","pt":"Xis"}}');
    expect(names._unsafeUnwrap().get("mapx")?.pt).toBe("Xis");
    expect(mapIdLabel("mapspider_woods")).toBe("Spider woods");
    expect(mapIdLabel("Meu mapa")).toBe("Meu mapa");
  });
});
