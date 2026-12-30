import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { isWikiUrl, parseLore } from "./lore";
import { parsePoe1Lore } from "./poe1";

function character(extra: Record<string, unknown> = {}) {
  return {
    id: "geonor",
    name: "Count Geonor",
    act: 1,
    kind: "boss",
    area: "G1_15",
    role: { en: "The Mad Wolf of Ogham", pt: "O Lobo Louco de Ogham" },
    summary: { en: "Lord of Ogham." },
    wiki: "https://www.poe2wiki.net/wiki/Count_Geonor",
    ...extra,
  };
}

function json(characters: unknown[]) {
  return JSON.stringify({
    intro: { en: "Wraeclast." },
    acts: [{ act: 1, title: { en: "Ogham" }, summary: { en: "It starts." } }],
    characters,
  });
}

describe("história", () => {
  it("lê atos e personagens, com rascunho como padrão", () => {
    const result = parseLore(json([character()]));
    expect(result.isOk()).toBe(true);
    const data = result._unsafeUnwrap();
    expect(data.acts[0].status).toBe("draft");
    expect(data.characters[0]).toMatchObject({
      id: "geonor",
      area: "G1_15",
      image: "",
      status: "draft",
    });
  });

  it("só aceita link e retrato da wiki por https", () => {
    expect(isWikiUrl("https://www.poe2wiki.net/images/a.png")).toBe(true);
    expect(isWikiUrl("http://www.poe2wiki.net/wiki/A")).toBe(false);
    expect(isWikiUrl("https://example.com/a.png")).toBe(false);
    expect(isWikiUrl("nada")).toBe(false);
    expect(
      parseLore(json([character({ wiki: "https://example.com/x" })])).isErr(),
    ).toBe(true);
    const outside = parseLore(
      json([character({ image: "https://example.com/a.png" })]),
    )._unsafeUnwrap();
    expect(outside.characters[0].image).toBe("");
  });

  it("recusa tipo e status desconhecidos", () => {
    expect(parseLore(json([character({ kind: "god" })])).isErr()).toBe(true);
    expect(parseLore(json([character({ status: "ok" })])).isErr()).toBe(true);
  });

  it("o arquivo do addon é válido e cada personagem tem texto nos dois idiomas", () => {
    const file = resolve(
      __dirname,
      "../../../../public/ext-data/lore/lore.json",
    );
    const data = parseLore(readFileSync(file, "utf8"))._unsafeUnwrap();
    expect(data.acts.map((act) => act.act)).toEqual([1, 2, 3, 4, 5, 6]);
    const areasFile = resolve(
      __dirname,
      "../../../../public/ext-data/reference/areas.json",
    );
    const areas = new Map<string, number>(
      (
        JSON.parse(readFileSync(areasFile, "utf8")) as {
          areas: { id: string; act: number }[];
        }
      ).areas.map((area) => [area.id, area.act]),
    );
    const ids = new Set<string>();

    for (const character of data.characters) {
      expect(ids.has(character.id)).toBe(false);
      ids.add(character.id);
      expect(character.summary.pt).toBeTruthy();
      expect(character.role.pt).toBeTruthy();

      // A área precisa existir e ser do mesmo ato do cartão.
      if (character.area) {
        expect(areas.get(character.area), character.id).toBe(character.act);
      }

      expect(character.details?.pt, character.id).toBeTruthy();
    }

    const places = new Set<string>();

    for (const place of data.places) {
      expect(areas.get(place.area), place.area).toBe(place.act);
      expect(place.summary?.pt, place.area).toBeTruthy();
      expect(place.text.pt, place.area).toBeTruthy();
      expect(places.has(place.area), place.area).toBe(false);
      places.add(place.area);
    }

    for (const act of data.acts) {
      expect(act.details?.pt).toBeTruthy();
      expect(data.places.some((place) => place.act === act.act)).toBe(true);
    }
  });

  it("o panorama do PoE 1 é válido e tem os dois idiomas", () => {
    const file = resolve(
      __dirname,
      "../../../../public/ext-data/lore/poe1.json",
    );
    const data = parsePoe1Lore(readFileSync(file, "utf8"))._unsafeUnwrap();
    const texts = [
      data.intro,
      ...data.essentials,
      ...data.chapters.flatMap((chapter) => [
        chapter.title,
        chapter.summary,
        chapter.details,
      ]),
      ...data.people.flatMap((person) => [
        person.role,
        person.summary,
        person.details,
      ]),
    ];

    for (const text of texts) {
      expect(text.pt, text.en).toBeTruthy();
    }

    // Quem é o Encapuzado só se descobre no fim do ato 2 do segundo jogo.
    expect(JSON.stringify(data)).not.toMatch(/Hooded|Encapuzado/);
  });
});
