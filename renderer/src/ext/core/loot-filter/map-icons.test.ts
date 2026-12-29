import { describe, expect, it } from "vitest";
import { readPublicFile } from "../../test-support/fixtures";
import {
  applyMapIcons,
  MAP_SUBJECTS,
  mapSubjectOf,
  SUBJECT_SHAPES,
  subjectMarks,
} from "./map-icons";
import { blocksOf, parseFilter } from "./parse-filter";
import { blockVisuals } from "./visuals";

const soft = parseFilter(readPublicFile("ext-data/loot-filter/default.filter"));
const iconsOf = (doc: typeof soft) =>
  blocksOf(doc).flatMap((block) => {
    const icon = blockVisuals(block).minimapIcon;
    return icon ? [{ type: block.type, ...icon }] : [];
  });

describe("ícones do mapa por assunto", () => {
  it("cada assunto tem uma forma só dele", () => {
    expect(new Set(Object.values(SUBJECT_SHAPES)).size).toBe(
      MAP_SUBJECTS.length,
    );
  });

  it("separa essência, presságio e runa da moeda comum", () => {
    expect(mapSubjectOf("currency")).toBe("currency");
    expect(mapSubjectOf("currency->omen")).toBe("omen");
    expect(mapSubjectOf("currency->essence")).toBe("essence");
    expect(mapSubjectOf("sockets->general")).toBe("rune");
    expect(mapSubjectOf("anyremaining")).toBeNull();
    expect(mapSubjectOf(undefined)).toBeNull();
  });

  it("troca só a forma: cor, tamanho e quantidade de marcas ficam", () => {
    const before = iconsOf(soft);
    const after = iconsOf(applyMapIcons(soft));
    expect(after.map(({ size, color }) => [size, color])).toEqual(
      before.map(({ size, color }) => [size, color]),
    );

    for (const { type, color, shape } of after) {
      const subject = mapSubjectOf(type);

      if (subject && color !== "Pink") {
        expect(shape).toBe(SUBJECT_SHAPES[subject]);
      }
    }
  });

  it("aceita a forma que a pessoa escolheu", () => {
    const icons = iconsOf(applyMapIcons(soft, { omen: "Cross" }));
    const omens = icons.filter(
      (i) => i.type === "currency->omen" && i.color !== "Pink",
    );
    expect(omens.length).toBeGreaterThan(0);
    expect(omens.every((i) => i.shape === "Cross")).toBe(true);
  });

  it("todo assunto da lista aparece no filtro", () => {
    expect([...subjectMarks(soft).keys()].sort()).toEqual(
      [...MAP_SUBJECTS].sort(),
    );
  });
});
