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
    .map((l) => /^\s+([A-Za-z]+)/.exec(l.replace(/^\s*#\s*/, " "))?.[1])
    .filter((k): k is string => !!k),
);

for (const k of [
  "SetFontSize",
  "SetTextColor",
  "SetBorderColor",
  "SetBackgroundColor",
  "PlayAlertSound",
  "CustomAlertSound",
  "PlayEffect",
  "MinimapIcon",
]) {
  KNOWN.add(k);
}

/** Erros de sintaxe do texto, um por linha problemática. */
function syntaxErrors(text: string): string[] {
  const errors: string[] = [];
  text.split("\n").forEach((raw, i) => {
    const line = raw.replace(/\s+#.*$/, "").trimEnd();
    const at = `linha ${i + 1}: ${raw}`;

    if (line.trim() === "" || line.trimStart().startsWith("#")) {
      return;
    }

    if (/undefined|NaN|null|\[object/.test(line)) {
      errors.push(at);
    }

    if (/^(Show|Hide|Minimal)\b/.test(line)) {
      return;
    }

    const [keyword, ...args] = line.trim().split(/\s+/);

    if (!/^\s/.test(line) || !KNOWN.has(keyword)) {
      errors.push(at);
      return;
    }

    if (/^Set\w+Color$/.test(keyword)) {
      const n = args.map(Number);
      const ok =
        (n.length === 3 || n.length === 4) &&
        n.every((v) => Number.isInteger(v) && v >= 0 && v <= 255);

      if (!ok) {
        errors.push(at);
      }
    }

    if (keyword === "SetFontSize") {
      const v = Number(args[0]);

      if (!Number.isInteger(v) || v < 1 || v > 45) {
        errors.push(at);
      }
    }

    if (keyword === "PlayAlertSound") {
      const [id, vol = "100"] = args.map(String);

      if (!/^\d+$/.test(id) || !/^\d+$/.test(vol) || Number(vol) > 300) {
        errors.push(at);
      }
    }

    if (keyword === "CustomAlertSound") {
      const m = /^CustomAlertSound "Overgrim\/([^"]+)" (\d+)$/.exec(
        line.trim(),
      );

      if (!m || !CUSTOM_SOUND_FILES.includes(m[1]) || Number(m[2]) > 300) {
        errors.push(at);
      }
    }

    if (keyword === "MinimapIcon" && !/^[0-2]$/.test(args[0] ?? "-1")) {
      errors.push(at);
    }
  });
  return errors;
}

/** Personalização pesada: mexe em blocos de todo tipo, de uma vez. */
function stressOverrides(): Pick<FilterOverrides, "tiers" | "moves"> {
  const blocks = blocksOf(doc).filter((b) => !b.commented);
  const tiers: FilterOverrides["tiers"] = {};
  blocks.forEach((b, i) => {
    if (i % 7 === 0) {
      tiers[b.key] = { visible: false };
    } else if (i % 7 === 1) {
      tiers[b.key] = { visible: true };
    } else if (i % 7 === 2) {
      tiers[b.key] = {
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
      tiers[b.key] = {
        visuals: { sound: null, effect: null, minimapIcon: null },
      };
    }
  });
  const withBases = blocks.filter((b) =>
    b.lines.some((l) => l.keyword === "BaseType" && l.text.includes("==")),
  );
  const [from, to] = withBases;
  const base = /"([^"]+)"/.exec(
    from.lines.find((l) => l.keyword === "BaseType")!.text,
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
