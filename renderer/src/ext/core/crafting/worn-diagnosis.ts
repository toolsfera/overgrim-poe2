import { statTemplate } from "../build-plan/slot-priorities";
import type { SnapshotItem } from "../build-checker/types";
import type { DiagnosisItem, DiagnosisMod } from "./item-diagnosis";
import { modsForBase, type ModGroup } from "./mods-by-base";
import type { ModTierData } from "./mod-tiers";

/**
 * A peça vestida (texto do PoB) no formato do diagnóstico, para a Oficina abrir com o que a pessoa
 * usa sem precisar fixar nada. O lado e o tier saem de comparar cada linha com os mods da base.
 */
export function wornDiagnosis(
  item: Pick<
    SnapshotItem,
    "rarity" | "mods" | "quality" | "itemLevel" | "corrupted"
  >,
  base: string,
  data: ModTierData,
  extra: Pick<DiagnosisItem, "slot" | "qualityClass">,
  label: (text: string) => string = (text) => text,
): DiagnosisItem {
  const pool = modsForBase(data, base, item.itemLevel ?? 100);
  return {
    rarity: item.rarity ?? "other",
    corrupted: Boolean(item.corrupted),
    mirrored: false,
    sanctified: false,
    mods: readMods(
      item.mods ?? [],
      [...pool.prefixes, ...pool.suffixes],
      label,
    ),
    quality: item.quality ?? 0,
    base,
    itemLevel: item.itemLevel,
    ...extra,
  };
}

/** O jogo escreve um mod de dois stats em duas linhas; os dados, numa só com barra. */
const parts = (text: string) => text.split(/\n| \/ /);

function readMods(
  lines: readonly string[],
  groups: readonly ModGroup[],
  label: (text: string) => string,
): DiagnosisMod[] {
  const left = [...lines];
  const mods: DiagnosisMod[] = [];
  // Os de duas linhas primeiro: sozinha, cada metade parece um mod comum.
  const ordered = [...groups].sort(
    (left, right) =>
      parts(right.tiers[0].text).length - parts(left.tiers[0].text).length,
  );

  for (const group of ordered) {
    const wanted = parts(group.tiers[0].text).map(template);
    const found = wanted.map((text) =>
      left.find((line) => template(line) === text),
    );

    if (found.some((line) => line === undefined)) {
      continue;
    }

    const own = found as string[];
    // Metades com o mesmo texto de dois mods simples: só vale se um tier couber nas duas.
    const rank = group.tiers.findIndex((tier) =>
      parts(tier.text).every((text, i) => inRange(own[i], text)),
    );

    if (rank < 0 && own.length > 1) {
      continue;
    }

    for (const line of own) {
      left.splice(left.indexOf(line), 1);
    }

    mods.push({
      label: own.map(label).join(" / "),
      gen: group.gen,
      rank: rank < 0 ? undefined : rank + 1,
      bestRankAtLevel: group.available
        ? group.tiers.length - group.available + 1
        : undefined,
      fractured: false,
      desecrated: false,
      refs: own.map(statTemplate),
      group: group.tiers[0].group,
    });
  }

  return [
    ...mods,
    ...left.map((line) => ({
      label: label(line),
      fractured: false,
      desecrated: false,
      refs: [statTemplate(line)],
    })),
  ];
}

const template = (text: string) => statTemplate(text).toLowerCase();

/** Os números da linha cabem nas faixas do tier? "+17%" em "+(15-19)%". */
function inRange(line: string, tier: string): boolean {
  const values = (line.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
  const ranges = [
    ...tier.matchAll(/\((\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)\)|(\d+(?:\.\d+)?)/g),
  ].map((match) =>
    match[3] === undefined
      ? [Number(match[1]), Number(match[2])]
      : [Number(match[3]), Number(match[3])],
  );
  return (
    values.length === ranges.length &&
    values.every((value, i) => value >= ranges[i][0] && value <= ranges[i][1])
  );
}
