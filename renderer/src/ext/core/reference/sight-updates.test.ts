import { describe, expect, it } from "vitest";
import type { SightsByArea } from "./area-sights";
import {
  applySightUpdates,
  readSightUpdate,
  sightUpdatePrompt,
  type UpdateArea,
} from "./sight-updates";

const text = "2026-12-22T12:00:00.000Z";
const same = (value: string) => ({ en: value, pt: value });
const areas: UpdateArea[] = [
  {
    id: "G3_9",
    name: "The Molten Vault",
    sights: [
      { kind: "boss", name: same("Mektul") },
      { kind: "chest", name: same("Molten Flow") },
      { kind: "boss", name: same("Rei"), reward: "G3_9:Rei" },
    ],
  },
];
const base: SightsByArea = new Map([
  ["G3_9", { name: same("Vault"), sights: [...areas[0].sights] }],
]);
const answer = (changes: unknown[], extra: object = {}) =>
  JSON.stringify({
    searched: true,
    patch: "1.0.0c",
    sources: ["https://poe2db.tw/us/The_Molten_Vault", "javascript:alert(1)"],
    changes,
    ...extra,
  });

describe("novidades da IA", () => {
  it("manda as áreas do ato com o que o app já conhece", () => {
    const prompt = sightUpdatePrompt(3, areas);
    expect(prompt).toContain('"id":"G3_9"');
    expect(prompt).toContain("Molten Flow");
  });

  it("aproveita só mudanças que batem com a lista", () => {
    const update = readSightUpdate(
      answer([
        { op: "add", area: "G3_9", kind: "chest", en: "New", pt: "Novo" },
        { op: "add", area: "G3_9", kind: "chest", en: "molten flow" },
        { op: "add", area: "G9_9", kind: "chest", en: "Outra" },
        { op: "add", area: "G3_9", kind: "dragão", en: "X" },
        { op: "remove", area: "G3_9", en: "Mektul" },
        { op: "remove", area: "G3_9", en: "Rei" },
        { op: "remove", area: "G3_9", en: "Nunca existiu" },
      ]),
      areas,
      text,
    );

    if (typeof update === "string") {
      throw new Error(update);
    }

    expect(update.sources).toEqual(["https://poe2db.tw/us/The_Molten_Vault"]);
    const list = applySightUpdates(base, [update]).get("G3_9")?.sights;
    expect(list?.map((sight) => sight.name.pt)).toEqual([
      "Molten Flow",
      "Rei",
      "Novo",
    ]);
    expect(base.get("G3_9")?.sights).toHaveLength(3);
  });

  it("recusa resposta sem pesquisa, sem fonte ou ilegível", () => {
    expect(readSightUpdate(answer([], { searched: false }), areas, text)).toBe(
      "no-web",
    );
    expect(readSightUpdate(answer([], { sources: [] }), areas, text)).toBe(
      "no-web",
    );
    expect(readSightUpdate("não sei", areas, text)).toBe("unreadable");
  });
});
