import { readPublicFile } from "../../test-support/fixtures";
import {
  applyCustomSounds,
  categorySoundOf,
  CUSTOM_SOUND_FILES,
  customSoundFile,
  SOUND_FOLDER,
  topSoundOf,
} from "./custom-sounds";
import { parseFilter } from "./parse-filter";
import { serializeFilter } from "./serialize";
import { applyStrictness } from "./strictness";

const soft = parseFilter(readPublicFile("ext-data/loot-filter/default.filter"));

describe("customSoundFile", () => {
  it("numera os sons comuns com dois dígitos", () => {
    expect(customSoundFile(1)).toBe("ec-01.mp3");
    expect(customSoundFile(16)).toBe("ec-16.mp3");
  });

  it("o som 6 (tier S) vira um por categoria", () => {
    expect(customSoundFile(6, "uniques")).toBe("top-unique.mp3");
    expect(customSoundFile(6, "gems->uncut")).toBe("top-gem.mp3");
    expect(customSoundFile(6, "maplike->special")).toBe("top-key.mp3");
    expect(customSoundFile(6, "miscmapitemsextra")).toBe("top-key.mp3");
    expect(customSoundFile(6, "currency->omen")).toBe("top-currency.mp3");
    expect(topSoundOf(undefined)).toBe("currency");
  });

  it("o som 3 vira o som da categoria do item; o resto fica no ec-03", () => {
    expect(customSoundFile(3, "ut->magic")).toBe("cat-gear.mp3");
    expect(customSoundFile(3, "uniques")).toBe("cat-unique.mp3");
    expect(customSoundFile(3, "exotic->exceptional")).toBe("cat-exotic.mp3");
    expect(customSoundFile(3, "exoticbases")).toBe("cat-exotic.mp3");
    expect(customSoundFile(3, "jewels->generic")).toBe("cat-gem.mp3");
    expect(customSoundFile(3, "artifact")).toBe("cat-relic.mp3");
    expect(customSoundFile(3, "currency")).toBe("ec-03.mp3");
    expect(customSoundFile(3)).toBe("ec-03.mp3");
    // só o som 3 muda pela categoria
    expect(customSoundFile(2, "uniques")).toBe("ec-02.mp3");
    expect(categorySoundOf("utility")).toBeNull();
  });

  it("lista 15 sons comuns, 4 do topo e 5 de categoria, sem repetir", () => {
    expect(CUSTOM_SOUND_FILES).toHaveLength(24);
    expect(new Set(CUSTOM_SOUND_FILES).size).toBe(24);
  });
});

describe("applyCustomSounds", () => {
  it.each([0, 3, 6] as const)(
    "no rigor %i, não sobra PlayAlertSound e só cita arquivos conhecidos",
    (level) => {
      const out = serializeFilter(
        applyCustomSounds(applyStrictness(soft, level)),
      );
      expect(out).not.toMatch(/PlayAlertSound/);
      const files = [...out.matchAll(/CustomAlertSound "([^"]+)" (\d+)/g)].map(
        (match) => match[1],
      );
      expect(files.length).toBeGreaterThan(0);

      for (const file of files) {
        expect(file.startsWith(`${SOUND_FOLDER}/`)).toBe(true);
        expect(CUSTOM_SOUND_FILES).toContain(
          file.slice(SOUND_FOLDER.length + 1),
        );
      }
    },
  );

  it("mantém o volume e não mexe em nenhuma outra linha", () => {
    const before = serializeFilter(soft).split("\n");
    const after = serializeFilter(applyCustomSounds(soft)).split("\n");
    expect(after).toHaveLength(before.length);
    before.forEach((line, i) => {
      const match = /PlayAlertSound (\d+) (\d+)/.exec(line);

      if (match) {
        expect(after[i]).toMatch(new RegExp(`" ${match[2]}$`));
      } else {
        expect(after[i]).toBe(line);
      }
    });
  });

  it("únicos T1 tocam o som de único do topo", () => {
    const out = serializeFilter(applyCustomSounds(soft));
    const block = out
      .split(/\n(?=Show|Hide|#Show|#Hide)/)
      .find((line) => /\$type->uniques \$tier->t1\b/.test(line));
    expect(block).toContain(`"${SOUND_FOLDER}/top-unique.mp3"`);
  });
});
