import type { Result } from "neverthrow";
import {
  FieldError,
  asObject,
  optionalNumber,
  readJson,
  requiredNumber,
  requiredOneOf,
  requiredString,
  type JsonReadError,
} from "../shared/json-reader";

/**
 * O que cada essência adiciona em cada tipo de peça. Dados gerados do Path of
 * Building do PoE 2 (src/ext/dev/game-data/build-crafting-data.mjs).
 */

export const ESSENCE_GRADES = [
  "lesser",
  "normal",
  "greater",
  "perfect",
] as const;
export type EssenceGrade = (typeof ESSENCE_GRADES)[number];

export interface EssenceStat {
  /** Id de trade do stat. */
  hash: number;
  /** Cada número do texto do mod, como faixa [mín, máx]. */
  values: Array<[number, number]>;
  /** O texto começa com "+". */
  plus: boolean;
}

export interface EssenceEffect {
  mod: string;
  /** Classes de item do jogo ("Body Armour", "Bow"...); "*" vale para qualquer peça. */
  classes: string[];
  gen?: "prefix" | "suffix";
  stats: EssenceStat[];
  /** Texto em inglês, como o PoB guarda. */
  text: string;
}

export interface Essence {
  id: string;
  /** Nome em inglês ("Greater Essence of the Body"). */
  name: string;
  /** Família ("Life", "FireResist", "Hysteria"...). */
  type: string;
  grade: EssenceGrade;
  /** Nível de área a partir do qual cai. */
  level: number;
  effects: EssenceEffect[];
}

/** Os tipos de peça da tabela e as classes do jogo que cada um junta. */
export const ESSENCE_SLOTS = {
  helmet: ["Helmet"],
  body: ["Body Armour"],
  gloves: ["Gloves"],
  boots: ["Boots"],
  shield: ["TowerShield", "Buckler", "Targe", "CrestShield"],
  focus: ["Focus"],
  belt: ["Belt"],
  amulet: ["Amulet"],
  ring: ["Ring"],
  quiver: ["Quiver"],
  oneHand: [
    "One Hand Sword",
    "One Hand Axe",
    "One Hand Mace",
    "Spear",
    "Dagger",
    "Flail",
  ],
  twoHand: [
    "Two Hand Sword",
    "Two Hand Axe",
    "Two Hand Mace",
    "Warstaff",
    "Talisman",
  ],
  bow: ["Bow"],
  crossbow: ["Crossbow"],
  wand: ["Wand"],
  staff: ["Staff"],
  sceptre: ["Sceptre"],
} as const satisfies Record<string, readonly string[]>;

export type EssenceSlot = keyof typeof ESSENCE_SLOTS;

/** Ordem das famílias na tabela: defesa e vida, depois ataque, depois conjurador. */
const FAMILY_ORDER = [
  "Life",
  "Defences",
  "FireResist",
  "ColdResist",
  "LightningResist",
  "Chaos",
  "Mana",
  "Attribute",
  "Rarity",
  "Physical",
  "Fire",
  "Cold",
  "Lightning",
  "Attack",
  "Speed",
  "Critical",
  "Caster",
  "SpeedCaster",
  "Ally",
];

/** O que a essência faz numa peça: os efeitos que valem para as classes dela. */
export function effectsFor(
  essence: Essence,
  slot: EssenceSlot,
): EssenceEffect[] {
  const classes: readonly string[] = ESSENCE_SLOTS[slot];
  return essence.effects.filter((effect) =>
    effect.classes.some(
      (itemClass) => itemClass === "*" || classes.includes(itemClass),
    ),
  );
}

export interface EssenceFamily {
  type: string;
  /** Essências da Corrupção (Histeria, Delírio...): uma só, sem grau. */
  special: boolean;
  /** A de grau normal, ou a única: dá o nome da família. */
  main: Essence;
  byGrade: Partial<Record<EssenceGrade, Essence>>;
}

/** Junta as essências por família, na ordem da tabela; as especiais vão no fim. */
export function essenceFamilies(essences: Essence[]): EssenceFamily[] {
  const byType = new Map<string, EssenceFamily>();

  for (const essence of essences) {
    let family = byType.get(essence.type);

    if (!family) {
      family = {
        type: essence.type,
        special: !FAMILY_ORDER.includes(essence.type),
        main: essence,
        byGrade: {},
      };
      byType.set(essence.type, family);
    }

    family.byGrade[essence.grade] = essence;

    if (essence.grade === "normal") {
      family.main = essence;
    }
  }

  const rank = (type: string) => {
    const i = FAMILY_ORDER.indexOf(type);
    return i < 0 ? FAMILY_ORDER.length : i;
  };
  return [...byType.values()].sort(
    (left, right) =>
      rank(left.type) - rank(right.type) || left.type.localeCompare(right.type),
  );
}

/**
 * Colunas do guia: as peças em grupos, para caber na tela. Dentro do grupo o
 * efeito pode mudar de uma peça para outra (vida no torso e nas luvas, dano em
 * arma de uma e de duas mãos); a célula diz em qual.
 */
export const ESSENCE_GUIDE_GROUPS = {
  armour: ["helmet", "body", "gloves", "boots"],
  offHand: ["shield", "focus", "quiver"],
  jewellery: ["belt", "amulet", "ring"],
  attack: ["oneHand", "twoHand", "bow", "crossbow"],
  caster: ["wand", "staff", "sceptre"],
} as const satisfies Record<string, readonly EssenceSlot[]>;

export type EssenceGuideGroup = keyof typeof ESSENCE_GUIDE_GROUPS;
export const ESSENCE_GUIDE_GROUP_IDS = Object.keys(
  ESSENCE_GUIDE_GROUPS,
) as EssenceGuideGroup[];

export interface GuideLine {
  /** Peças do grupo com este efeito. */
  slots: EssenceSlot[];
  effects: EssenceEffect[];
}

export interface GuideCell {
  /** Um efeito por linha, peças com o mesmo efeito juntas; vazio = não funciona no grupo. */
  lines: GuideLine[];
  /** O mesmo efeito em todas as peças do grupo: não precisa dizer a peça. */
  wholeGroup: boolean;
  /** Peças do grupo onde não funciona, quando funciona em alguma outra. */
  missing: EssenceSlot[];
}

/** A mesma célula vista por uma peça só; vazia quando a essência não funciona nela. */
export function guideCellForSlot(
  cell: GuideCell,
  slot: EssenceSlot,
): GuideCell {
  const line = cell.lines.find((line) => line.slots.includes(slot));
  return {
    lines: line ? [{ slots: [slot], effects: line.effects }] : [],
    wholeGroup: true,
    missing: [],
  };
}

export interface GuideRow {
  family: EssenceFamily;
  grade: EssenceGrade;
  essence: Essence;
  /** Primeira versão da família: a linha que leva o nome. */
  first: boolean;
  /** Quantas versões a família tem (linhas que o nome ocupa). */
  span: number;
  cells: Record<EssenceGuideGroup, GuideCell>;
}

function guideCell(essence: Essence, group: EssenceGuideGroup): GuideCell {
  const slots: readonly EssenceSlot[] = ESSENCE_GUIDE_GROUPS[group];
  const lines: GuideLine[] = [];
  const missing: EssenceSlot[] = [];

  for (const slot of slots) {
    const effects = effectsFor(essence, slot);

    if (!effects.length) {
      missing.push(slot);
      continue;
    }

    const key = effects.map((effect) => effect.mod).join("|");
    const line = lines.find(
      (line) => line.effects.map((effect) => effect.mod).join("|") === key,
    );

    if (line) {
      line.slots.push(slot);
    } else {
      lines.push({ slots: [slot], effects });
    }
  }

  return {
    lines,
    wholeGroup: lines.length === 1 && !missing.length,
    missing: lines.length ? missing : [],
  };
}

/**
 * O guia inteiro: uma linha por essência (família e versão), uma coluna por
 * grupo de peças. As corrompidas vêm por último, como em `essenceFamilies`.
 */
export function essenceGuide(families: EssenceFamily[]): GuideRow[] {
  return families.flatMap((family) => {
    const grades = ESSENCE_GRADES.filter((group) => family.byGrade[group]);
    return grades.map((grade, i) => {
      const essence = family.byGrade[grade]!;
      const cells = {} as Record<EssenceGuideGroup, GuideCell>;

      for (const group of ESSENCE_GUIDE_GROUP_IDS) {
        cells[group] = guideCell(essence, group);
      }

      return {
        family,
        grade,
        essence,
        first: i === 0,
        span: grades.length,
        cells,
      };
    });
  });
}

export function parseEssences(json: string): Result<Essence[], JsonReadError> {
  return readJson(json, (raw) => {
    const root = asObject(raw, "$");

    if (!Array.isArray(root.essences)) {
      throw new FieldError("$.essences", "array");
    }

    return root.essences.map((essence, i) =>
      readEssence(essence, `$.essences[${i}]`),
    );
  });
}

function readEssence(raw: unknown, path: string): Essence {
  const obj = asObject(raw, path);

  if (!Array.isArray(obj.effects)) {
    throw new FieldError(`${path}.effects`, "array");
  }

  return {
    id: requiredString(obj, "id", path),
    name: requiredString(obj, "name", path),
    type: requiredString(obj, "type", path),
    grade: requiredOneOf(obj, "grade", path, ESSENCE_GRADES),
    level: optionalNumber(obj, "level", path) ?? 1,
    effects: obj.effects.map((effect, i) =>
      readEffect(effect, `${path}.effects[${i}]`),
    ),
  };
}

function readEffect(raw: unknown, path: string): EssenceEffect {
  const obj = asObject(raw, path);
  const classes = obj.classes;

  if (
    !Array.isArray(classes) ||
    classes.some((name) => typeof name !== "string")
  ) {
    throw new FieldError(`${path}.classes`, "string[]");
  }

  if (!Array.isArray(obj.stats)) {
    throw new FieldError(`${path}.stats`, "array");
  }

  const effect: EssenceEffect = {
    mod: requiredString(obj, "mod", path),
    classes: classes as string[],
    stats: obj.stats.map((stat, i) => readStat(stat, `${path}.stats[${i}]`)),
    text: requiredString(obj, "text", path),
  };

  if (obj.gen !== undefined) {
    effect.gen = requiredOneOf(obj, "gen", path, ["prefix", "suffix"] as const);
  }

  return effect;
}

function readStat(raw: unknown, path: string): EssenceStat {
  const obj = asObject(raw, path);
  const values = obj.values ?? [];

  if (
    !Array.isArray(values) ||
    values.some(
      (range) =>
        !Array.isArray(range) ||
        range.length !== 2 ||
        range.some((count) => typeof count !== "number"),
    )
  ) {
    throw new FieldError(`${path}.values`, "[number, number][]");
  }

  return {
    hash: requiredNumber(obj, "hash", path),
    values: values as Array<[number, number]>,
    plus: obj.plus === true,
  };
}

/** "(4-6)" ou "4", como o jogo escreve a faixa. */
export function formatRange([low, high]: [number, number]): string {
  return low === high ? `${low}` : `(${low}-${high})`;
}

/**
 * Preenche um texto de stat com "#" (como o EE2 guarda) com as faixas da essência.
 * Devolve undefined se o número de "#" não bate com o de valores.
 */
export function fillStatTemplate(
  template: string,
  stat: EssenceStat,
): string | undefined {
  const holes = template.split("#").length - 1;

  if (holes !== stat.values.length) {
    return undefined;
  }

  let i = 0;
  const text = template.replace(/#/g, () => formatRange(stat.values[i++]));
  return stat.plus && stat.values.length && stat.values[0][0] >= 0
    ? `+${text}`
    : text;
}
