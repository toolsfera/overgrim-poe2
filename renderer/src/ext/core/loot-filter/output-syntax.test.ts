import { readPublicFile } from "../../test-support/fixtures";
import { applyBuildAdjust } from "./build-adjust";
import { applyCustomSounds, CUSTOM_SOUND_FILES } from "./custom-sounds";
import { applyOverrides } from "./customize";
import { applyUniformFontSize } from "./font-size";
import { blocksOf, parseFilter } from "./parse-filter";
import { serializeFilter } from "./serialize";
import { applyStrictness } from "./strictness";
import type { FilterOverrides, StrictnessLevel } from "./types";

// Sanidade do arquivo final: o jogo recusa o filtro inteiro por uma linha inválida,
// então qualquer combinação de rigor + build + personalização precisa sair limpa.

const source = readPublicFile("ext-data/loot-filter/default.filter");
const doc = parseFilter(source);

/** Palavras-chave que o próprio filtro do NeverSink usa: nada além delas pode sair. */
const KNOWN = new Set(
  source
    .split("\n")
    .map((line) => /^\s+([A-Za-z]+)/.exec(line.replace(/^\s*#\s*/, " "))?.[1])
    .filter((text): text is string => !!text),
);

for (const key of [
  "SetFontSize",
  "SetTextColor",
  "SetBorderColor",
  "SetBackgroundColor",
  "PlayAlertSound",
  "CustomAlertSound",
  "PlayEffect",
  "MinimapIcon",
]) {
  KNOWN.add(key);
}

/** Erros de sintaxe do texto, um por linha problemática. */
function syntaxErrors(text: string): string[] {
  const errors: string[] = [];
  text.split("\n").forEach((raw, i) => {
    const line = raw.replace(/\s+#.*$/, "").trimEnd();
    const path = `linha ${i + 1}: ${raw}`;

    if (line.trim() === "" || line.trimStart().startsWith("#")) {
      return;
    }

    if (/undefined|NaN|null|\[object/.test(line)) {
      errors.push(path);
    }

    if (/^(Show|Hide|Minimal)\b/.test(line)) {
      return;
    }

    const [keyword, ...args] = line.trim().split(/\s+/);

    if (!/^\s/.test(line) || !KNOWN.has(keyword)) {
      errors.push(path);
      return;
    }

    if (/^Set\w+Color$/.test(keyword)) {
      const list = args.map(Number);
      const ok =
        (list.length === 3 || list.length === 4) &&
        list.every(
          (value) => Number.isInteger(value) && value >= 0 && value <= 255,
        );

      if (!ok) {
        errors.push(path);
      }
    }

    if (keyword === "SetFontSize") {
      const value = Number(args[0]);

      if (!Number.isInteger(value) || value < 1 || value > 45) {
        errors.push(path);
      }
    }

    if (keyword === "PlayAlertSound") {
      const [id, vol = "100"] = args.map(String);

      if (!/^\d+$/.test(id) || !/^\d+$/.test(vol) || Number(vol) > 300) {
        errors.push(path);
      }
    }

    if (keyword === "CustomAlertSound") {
      const match = /^CustomAlertSound "Overgrim\/([^"]+)" (\d+)$/.exec(
        line.trim(),
      );

      if (
        !match ||
        !CUSTOM_SOUND_FILES.includes(match[1]) ||
        Number(match[2]) > 300
      ) {
        errors.push(path);
      }
    }

    if (keyword === "MinimapIcon" && !/^[0-2]$/.test(args[0] ?? "-1")) {
      errors.push(path);
    }
  });
  return errors;
}

/** Personalização pesada: mexe em blocos de todo tipo, de uma vez. */
function stressOverrides(): Pick<FilterOverrides, "tiers" | "moves"> {
  const blocks = blocksOf(doc).filter((block) => !block.commented);
  const tiers: FilterOverrides["tiers"] = {};
  blocks.forEach((right, i) => {
    if (i % 7 === 0) {
      tiers[right.key] = { visible: false };
    } else if (i % 7 === 1) {
      tiers[right.key] = { visible: true };
    } else if (i % 7 === 2) {
      tiers[right.key] = {
        visuals: {
          fontSize: 45,
          textColor: { r: 255, g: 0, b: 0, a: 255 },
          borderColor: { r: 0, g: 0, b: 0 },
          backgroundColor: { r: 10, g: 20, b: 30, a: 200 },
          sound: { id: 16, volume: 300 },
          effect: { color: "Cyan", temp: true },
          minimapIcon: { size: 0, color: "Yellow", shape: "Star" },
        },
      };
    } else if (i % 7 === 3) {
      tiers[right.key] = {
        visuals: { sound: null, effect: null, minimapIcon: null },
      };
    }
  });
  const withBases = blocks.filter((block) =>
    block.lines.some(
      (line) => line.keyword === "BaseType" && line.text.includes("=="),
    ),
  );
  const [from, to] = withBases;
  const base = /"([^"]+)"/.exec(
    from.lines.find((line) => line.keyword === "BaseType")!.text,
  )![1];
  return { tiers, moves: [{ baseType: base, from: from.key, to: to.key }] };
}

describe("arquivo gerado", () => {
  it("o validador pega linhas quebradas", () => {
    const bad = [
      "Show",
      "  SetTextColor 300 0 0",
      "  SetFontSize undefined",
      "  PlayAlertSound 3 999",
      "  MinimapIcon 5 Red Star",
      "  Frobnicate 1",
      "SetTextColor 1 2 3",
    ].join("\n");
    expect(new Set(syntaxErrors(bad)).size).toBe(6);
  });

  it("o filtro base já passa no validador", () => {
    expect(syntaxErrors(source)).toEqual([]);
  });

  it.each([0, 1, 2, 3, 4, 5, 6] as StrictnessLevel[])(
    "rigor %i + build + personalização pesada sai sem linha inválida",
    (level) => {
      const strict = applyStrictness(doc, level);
      const adjusted = applyUniformFontSize(
        applyBuildAdjust(strict, ["Bows", "Quivers"]),
      );
      const { doc: out, orphans } = applyOverrides(adjusted, stressOverrides());
      const text = serializeFilter(applyCustomSounds(out));
      expect(orphans).toEqual([]);
      expect(syntaxErrors(text)).toEqual([]);
      // Todo bloco continua com cabeçalho e nada some do arquivo.
      expect(blocksOf(parseFilter(text))).toHaveLength(blocksOf(doc).length);
    },
  );
});
