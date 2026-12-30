import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { fightsFirst, parseAreaSights, sightRows } from "./area-sights";
import { parseCampaign, rewardKey, type QuestReward } from "./areas";

const read = (file: string) =>
  readFileSync(`public/ext-data/reference/${file}`, "utf8");
const sights = parseAreaSights(read("area-sights.json"))._unsafeUnwrap();
const campaign = parseCampaign(read("areas.json"))._unsafeUnwrap();

describe("o que há em cada área", () => {
  it("traz o chefe e o baú do Cofre Derretido, em português", () => {
    const vault = sights.get("G3_9");
    expect(vault?.name.pt).toBe("O Cofre Derretido");
    expect(vault?.sights.map((sight) => [sight.kind, sight.name.pt])).toEqual([
      ["boss", "Mektul, o Mestre da Forja"],
      ["chest", "Fluxo Derretido"],
    ]);
  });

  it("cobre toda área da campanha que não é cidade", () => {
    const missing = campaign.areas.filter(
      (area) => !area.town && !sights.has(area.id),
    );
    expect(missing.map((area) => area.id)).toEqual([]);
  });

  it("não repete a chave de um lugar e só liga a recompensas que existem", () => {
    const known = new Set(campaign.rewards.map(rewardKey));

    for (const [id, { sights: list }] of sights) {
      const keys = sightRows(id, list, campaign.rewards, () => "open").map(
        (row) => row.key,
      );
      expect(new Set(keys).size, id).toBe(keys.length);

      for (const sight of list) {
        if (sight.reward) {
          expect(known).toContain(sight.reward);
        }
      }
    }
  });

  it("recusa um tipo desconhecido", () => {
    const json = JSON.stringify({
      areas: {
        X: {
          name: { en: "a", pt: "a" },
          sights: [{ kind: "dragon", name: { en: "a", pt: "a" } }],
        },
      },
    });
    expect(parseAreaSights(json).isErr()).toBe(true);
  });
});

describe("linhas do cartão", () => {
  const text = (text: string) => ({ en: text, pt: text });
  const reward = (quest: string): QuestReward => ({
    area: "A",
    quest,
    stats: ["+30 to Spirit"],
    options: [],
    points: 0,
  });

  it("junta o chefe com a recompensa dele e põe o que é permanente primeiro", () => {
    const rows = sightRows(
      "A",
      [
        { kind: "chest", name: text("Baú") },
        { kind: "boss", name: text("Chefe") },
        { kind: "boss", name: text("Rei"), reward: "A:King" },
      ],
      [reward("King"), reward("Sem ícone")],
      (key) =>
        key === "A:King" ? "done" : key === "sight:A:Baú" ? "likely" : "open",
    );
    expect(rows.map((row) => [row.key, row.state])).toEqual([
      ["A:King", "done"],
      ["A:Sem ícone", "open"],
      ["sight:A:Chefe", "open"],
      ["sight:A:Baú", "likely"],
    ]);
  });

  it("sobre o jogo, chefes e raros vêm antes do resto", () => {
    const rows = sightRows(
      "A",
      [
        { kind: "chest", name: text("Baú"), reward: "A:Baú" },
        { kind: "rare", name: text("Raro") },
        { kind: "camp", name: text("Acampamento") },
        { kind: "boss", name: text("Chefe") },
      ],
      [reward("Baú")],
      () => "open",
    );
    expect(fightsFirst(rows).map((row) => row.kind)).toEqual([
      "boss",
      "rare",
      "chest",
      "camp",
    ]);
  });
});
