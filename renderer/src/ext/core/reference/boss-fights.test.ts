import { describe, expect, it } from "vitest";
import type { ClientLogEvent } from "@ipc/types";
import type { AreaSight, AreaSights } from "./area-sights";
import { createFightTracker, ofCharacter } from "./boss-fights";

const entry = { ts: 0, ms: 0 };
const zone = (id: string, value = 0): ClientLogEvent => ({
  ...entry,
  ts: value,
  type: "load-zone",
  zone: id,
  areaLevel: 41,
  seed: 1,
});
const line: ClientLogEvent = { ...entry, type: "log" };
const death: ClientLogEvent = {
  ...entry,
  type: "player-death",
  charName: "Eu",
};
const levelUp = (charName: string): ClientLogEvent => ({
  ...entry,
  type: "level-up",
  level: 2,
  charName,
  charClass: "Witch",
});

const boss = (en: string, pt: string, lastWords?: string[]): AreaSight => ({
  kind: "boss",
  name: { en, pt },
  lastWords,
});
const area = (id: string) => ({
  id,
  name: id,
  act: 3,
  level: 41,
  town: false,
  waypoint: false,
  alias: [],
});

function tracker() {
  const t = createFightTracker(
    { areas: [area("G3_9"), area("G2_4_3")], rewards: [] },
    () =>
      new Map<string, AreaSights>([
        [
          "Conquerors_Caravan",
          {
            name: { en: "", pt: "" },
            act: 2,
            sights: [
              {
                kind: "battle",
                name: { en: "Bandit Caravan", pt: "Caravana" },
              },
            ],
          },
        ],
        [
          "G3_9",
          {
            name: { en: "", pt: "" },
            sights: [
              boss("Mektul, the Forgemaster", "Mektul, o Mestre da Forja"),
            ],
          },
        ],
        [
          "G2_4_3",
          {
            name: { en: "", pt: "" },
            sights: [boss("Azarian", "Azarian", ["Ela não... me quis..."])],
          },
        ],
      ]),
  );
  const names = (event: ClientLogEvent, text = "") =>
    t
      .feed(event, text)
      .map((result) => [result.sight.name.en.split(",")[0], result.sure]);
  return names;
}

const MEKTUL = "Mektul, o Mestre da Forja: <<set:F>><<set:S>><<set:FS>>";

describe("chefes pelo log", () => {
  it("quem lutou e saiu vivo provavelmente venceu", () => {
    const feed = tracker();
    feed(zone("g3_9"));
    expect(feed(line, `${MEKTUL}Perfeição derretida!`)).toEqual([]);
    feed(line, `${MEKTUL}Kamasa... me dê força!`);
    expect(feed(zone("g3_town"))).toEqual([["Mektul", false]]);
    expect(feed(zone("g3_9"))).toEqual([]);
  });

  it("morrer depois da última fala não conta; voltar e vencer conta", () => {
    const feed = tracker();
    feed(zone("g3_9"));
    feed(line, `${MEKTUL}a`);
    feed(line, `${MEKTUL}b`);
    feed(death);
    expect(feed(zone("g3_town"))).toEqual([]);
    feed(zone("g3_9"));
    feed(line, `${MEKTUL}a`);
    feed(line, `${MEKTUL}b`);
    expect(feed(zone("g3_town"))).toHaveLength(1);
  });

  it("uma fala só, outra área ou o chat não contam", () => {
    const feed = tracker();
    feed(zone("g3_9"));
    feed(line, `${MEKTUL}a`);
    feed(line, "#Mektul, o Mestre da Forja: b");
    expect(feed(zone("g2_4_3"))).toEqual([]);
    feed(line, `${MEKTUL}a`);
    feed(line, `${MEKTUL}b`);
    expect(feed(zone("g3_9"))).toEqual([]);
  });

  it("a fala de morte dá certeza, e sem ela o chefe segue vivo", () => {
    const feed = tracker();
    feed(zone("g2_4_3"));
    feed(line, "Azarian: Morra!");
    feed(line, "Azarian: Pai!");
    expect(feed(zone("g3_9"))).toEqual([]);
    feed(zone("g2_4_3"));
    expect(
      feed(line, "Azarian: <<set:F>><<set:S>><<set:FS>>Ela não... me quis..."),
    ).toEqual([["Azarian", true]]);
  });
});

describe("batalhas da liga", () => {
  it("sair vivo depois de um tempo é ter vencido", () => {
    const feed = tracker();
    feed(zone("conquerors_caravan", 0));
    expect(feed(zone("g2_town", 200_000))).toEqual([["Bandit Caravan", false]]);
  });

  it("entrar e sair, ou morrer lá dentro, não conta", () => {
    const feed = tracker();
    feed(zone("conquerors_caravan", 0));
    expect(feed(zone("g2_town", 5_000))).toEqual([]);
    feed(zone("conquerors_caravan", 10_000));
    feed(death);
    expect(feed(zone("g2_town", 300_000))).toEqual([]);
  });
});

describe("log do personagem", () => {
  it("separa um personagem novo do anterior", () => {
    const log = [
      levelUp("Antigo"),
      zone("g3_9"),
      zone("g1_1"),
      zone("g1_2"),
      levelUp("Novo"),
      zone("g2_1"),
    ].map((event, id) => ({ event, id }));
    expect(ofCharacter(log, "Novo").map((reason) => reason.id)).toEqual([
      2, 3, 4, 5,
    ]);
    expect(ofCharacter(log, "Antigo").map((reason) => reason.id)).toEqual([
      0, 1,
    ]);
  });
});
