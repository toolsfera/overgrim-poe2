import { hideBlock } from "./strictness";
import type {
  BodyLine,
  BuildDefence,
  BuildFilter,
  FilterBlock,
  FilterDocument,
  TierOverride,
} from "./types";
import { quotedValues } from "./visuals";

export const BUILD_DEFENCES: readonly BuildDefence[] = [
  "armour",
  "evasion",
  "energyShield",
];
const DEFENCE_KEYWORD: Record<BuildDefence, string> = {
  armour: "BaseArmour",
  evasion: "BaseEvasion",
  energyShield: "BaseEnergyShield",
};
const ARMOUR_CLASSES = ["Body Armours", "Boots", "Gloves", "Helmets"];
const JEWELLERY_CLASSES = ["Amulets", "Belts", "Rings"];

type Overrides = Record<string, TierOverride>;

const isBlock = (item: FilterDocument["items"][number]): item is FilterBlock =>
  item.kind === "block";

function line(text: string, commented = false): BodyLine {
  return { keyword: text.split(" ", 1)[0], commented, text };
}

function quoted(names: readonly string[]): string {
  return names.map((name) => `"${name}"`).join(" ");
}

function listOf(block: FilterBlock, keyword: string): string[] | undefined {
  const found = block.lines.find(
    (line) =>
      !line.commented && line.keyword === keyword && / == /.test(line.text),
  );
  return found && quotedValues(found.text);
}

/** Regra que segura o equipamento raro dos mapas que nenhuma outra mostrou. */
function isRareHideLayer(block: FilterBlock): boolean {
  return block.type === "hidelayer" && block.tier === "raresendgame";
}

/** Toda classe de arma e mão secundária que o filtro conhece nos mapas. */
export function buildWeaponClasses(source: FilterDocument): string[] {
  const layer = source.items.filter(isBlock).find(isRareHideLayer);
  const skip = [...ARMOUR_CLASSES, ...JEWELLERY_CLASSES];
  return ((layer && listOf(layer, "Class")) ?? []).filter(
    (name) => !skip.includes(name),
  );
}

/** Regras de equipamento raro dos dois melhores tiers de base. */
function isBestRare(block: FilterBlock): boolean {
  return (
    /^rr(->jewellery(eg)?)?$/.test(block.type ?? "") &&
    /^t[12](_|$)/.test(block.tier ?? "")
  );
}

/** As bases que o próprio filtro põe nos dois melhores tiers de raros. */
export function bestRareBases(source: FilterDocument): string[] {
  return [
    ...new Set(
      source.items
        .filter(isBlock)
        .filter(isBestRare)
        .flatMap((block) => listOf(block, "BaseType") ?? []),
    ),
  ];
}

/** Dessas bases, quais o rigor de `doc` esconde em pelo menos um nível de item. */
export function bestRaresCut(doc: FilterDocument): Set<string> {
  return new Set(
    doc.items
      .filter(isBlock)
      .filter(isBestRare)
      .filter((block) => block.commented || block.action === "Hide")
      .flatMap((block) =>
        block.lines
          .filter((line) => line.keyword === "BaseType")
          .flatMap((line) => quotedValues(line.text)),
      ),
  );
}

/** Uma peça serve quando toda defesa que ela tem está entre as da build. */
export function fitsDefences(
  piece: Partial<Record<BuildDefence, number>>,
  defences: readonly BuildDefence[],
): boolean {
  const own = BUILD_DEFENCES.filter((defence) => (piece[defence] ?? 0) > 0);
  return own.length > 0 && own.every((defence) => defences.includes(defence));
}

/**
 * As defesas que a build veste: as que aparecem em pelo menos metade das peças em que
 * aparece a principal. Uma luva fora do padrão não muda o filtro.
 */
export function mainDefences(
  pieces: readonly Partial<Record<BuildDefence, number>>[],
): BuildDefence[] {
  const count = (defence: BuildDefence) =>
    pieces.filter((piece) => (piece[defence] ?? 0) > 0).length;
  const top = Math.max(0, ...BUILD_DEFENCES.map(count));
  return top
    ? BUILD_DEFENCES.filter((defence) => count(defence) * 2 > top)
    : [];
}

function rareBlock(
  index: number,
  classes: readonly string[],
  conditions: string[],
): FilterBlock {
  return {
    kind: "block",
    key: `ec-build|show|${index}`,
    section: "1700",
    action: "Show",
    commented: false,
    headerRest: " # Overgrim: gear for my build",
    lines: [
      "Rarity Rare",
      `Class == ${quoted(classes)}`,
      ...conditions,
      "AreaLevel >= 65",
      "SetFontSize 28",
      "SetBorderColor 103 171 143 180",
      "SetBackgroundColor 20 20 0 200",
      "DisableDropSound True",
    ].map((text) => line(text)),
  };
}

/** Raros da build que chegariam à regra que esconde o resto. */
function rareBlocks(source: FilterDocument, build: BuildFilter): FilterBlock[] {
  const defences = build.defences ?? [];
  const best =
    build.showRares === "best"
      ? [`BaseType == ${quoted(bestRareBases(source))}`]
      : [];
  const other = BUILD_DEFENCES.filter((defence) => !defences.includes(defence));
  const plain = [...build.weaponClasses, ...JEWELLERY_CLASSES];
  return [
    rareBlock(0, plain, best),
    ...(defences.length
      ? [
          rareBlock(1, ARMOUR_CLASSES, [
            ...best,
            ...other.map((defence) => `${DEFENCE_KEYWORD[defence]} 0`),
          ]),
        ]
      : []),
  ];
}

/** Equipamento comum dos mapas: o que tem valor já foi mostrado por regras anteriores. */
function isOrdinaryMapGear(block: FilterBlock): boolean {
  return (
    block.type === "rr" ||
    block.type === "endgame->normalcraft->any" ||
    (block.type === "lowstrictnessshowlayer" &&
      (block.tier === "raresendgameany" ||
        block.tier === "normalmagicendgameany"))
  );
}

/**
 * Cópias da regra que escondem só o que a build não usa. Ficam coladas na regra copiada,
 * para não passar na frente de nenhuma outra.
 */
function unusedBlocks(
  block: FilterBlock,
  unusedWeapons: readonly string[],
  unusedDefences: readonly BuildDefence[],
): FilterBlock[] {
  const own = listOf(block, "Class");
  const within = (classes: readonly string[]) =>
    own ? classes.filter((name) => own.includes(name)) : classes;
  const copy = (suffix: string, classes: readonly string[], extra: string[]) =>
    classes.length
      ? [
          hideBlock({
            ...block,
            key: `ec-build|hide|${suffix}|${block.key}`,
            marker: undefined,
            type: undefined,
            tier: undefined,
            headerRest: " # Overgrim: gear my build does not use",
            lines: [
              ...block.lines.filter(
                (line) => !line.commented && line.keyword !== "Class",
              ),
              line(`Class == ${quoted(classes)}`),
              // Peça com qualidade ou encaixe ainda vale pelo que devolve no reciclador.
              line("Quality 0"),
              line("Sockets 0"),
              ...extra.map((text) => line(text)),
            ],
          }),
        ]
      : [];
  return [
    ...copy("weapon", within(unusedWeapons), []),
    ...unusedDefences.flatMap((defence) =>
      copy(defence, within(ARMOUR_CLASSES), [
        `${DEFENCE_KEYWORD[defence]} > 0`,
      ]),
    ),
  ];
}

/**
 * Última palavra sobre o equipamento dos mapas: mostra os raros que servem à build e que
 * o rigor cortaria, e esconde o equipamento comum que ela não usa. Um tier que o usuário
 * forçou a aparecer em Personalizar continua como está.
 */
export function applyBuildGear(
  doc: FilterDocument,
  source: FilterDocument,
  build: BuildFilter | undefined,
  tiers: Overrides = {},
): FilterDocument {
  if (!build) {
    return doc;
  }

  const defences = build.defences ?? [];
  const hides = build.hideUnused !== false;
  const unusedWeapons =
    hides && build.weaponClasses.length
      ? buildWeaponClasses(source).filter(
          (name) => !build.weaponClasses.includes(name),
        )
      : [];
  const unusedDefences =
    hides && defences.length
      ? BUILD_DEFENCES.filter((defence) => !defences.includes(defence))
      : [];

  if (!build.showRares && !unusedWeapons.length && !unusedDefences.length) {
    return doc;
  }

  return {
    ...doc,
    items: doc.items.flatMap((block): FilterDocument["items"] => {
      if (!isBlock(block) || block.commented) {
        return [block];
      }

      if (isRareHideLayer(block) && build.showRares) {
        return [...rareBlocks(source, build), block];
      }

      if (
        block.action !== "Show" ||
        !isOrdinaryMapGear(block) ||
        tiers[block.key]?.visible
      ) {
        return [block];
      }

      return [...unusedBlocks(block, unusedWeapons, unusedDefences), block];
    }),
  };
}
