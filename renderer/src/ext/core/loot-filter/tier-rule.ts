import type { FilterBlock } from "./types";
import { quotedValues } from "./visuals";

/** Um intervalo de números; sem `min` ou `max`, aberto daquele lado. */
export interface NumberRange {
  min?: number;
  max?: number;
}

const RANGES = {
  AreaLevel: "area",
  ItemLevel: "itemLevel",
  StackSize: "stack",
  Quality: "quality",
  Sockets: "sockets",
  GemLevel: "gemLevel",
  WaystoneTier: "waystone",
  UnidentifiedItemTier: "unidentified",
} as const;
const FLAGS = {
  Corrupted: "corrupted",
  TwiceCorrupted: "twiceCorrupted",
  Mirrored: "mirrored",
  Identified: "identified",
  AnyEnchantment: "enchanted",
  IsVaalUnique: "vaalUnique",
  HasVaalUniqueMod: "vaalUnique",
} as const;
const PRESENT = {
  HasExplicitMod: "mods",
  BaseArmour: "armour",
  BaseEvasion: "evasion",
  BaseEnergyShield: "energyShield",
  // `Continue`: a regra não decide o item, só muda como a próxima o mostra.
  Continue: "decorator",
} as const;

export type RangeKey = (typeof RANGES)[keyof typeof RANGES];
export type FlagKey =
  (typeof FLAGS)[keyof typeof FLAGS] | (typeof PRESENT)[keyof typeof PRESENT];

/** O que uma regra do filtro exige, para a tela escrever em vez do código dela. */
export interface TierRule {
  bases: string[];
  classes: string[];
  /** Vazio quando vale para qualquer raridade que não seja única. */
  rarities: string[];
  ranges: Partial<Record<RangeKey, NumberRange>>;
  flags: FlagKey[];
}

const NON_UNIQUE = ["Normal", "Magic", "Rare"];

function has<T extends object>(map: T, key: string): key is keyof T & string {
  return Object.prototype.hasOwnProperty.call(map, key);
}

function narrow(range: NumberRange, text: string): NumberRange {
  const match = /^\w+\s*(>=|<=|==|=|>|<)?\s*(\d+)/.exec(text);

  if (!match) {
    return range;
  }

  const operation = match[1] ?? "==";
  const value = Number(match[2]);
  const min =
    operation === ">"
      ? value + 1
      : operation === "<" || operation === "<="
        ? undefined
        : value;
  const max =
    operation === "<"
      ? value - 1
      : operation === ">" || operation === ">="
        ? undefined
        : value;
  return {
    min: min === undefined ? range.min : Math.max(min, range.min ?? min),
    max: max === undefined ? range.max : Math.min(max, range.max ?? max),
  };
}

export function tierRule(block: FilterBlock): TierRule {
  const rule: TierRule = {
    bases: [],
    classes: [],
    rarities: [],
    ranges: {},
    flags: [],
  };
  const flag = (key: FlagKey) => {
    if (!rule.flags.includes(key)) {
      rule.flags.push(key);
    }
  };

  for (const { commented, keyword, text } of block.lines) {
    // Num bloco desligado pelo rigor todas as linhas estão comentadas, e ainda dizem o que ele é.
    if (commented && !block.commented) {
      continue;
    }

    if (keyword === "BaseType") {
      rule.bases = quotedValues(text);
    } else if (keyword === "Class") {
      rule.classes = quotedValues(text);
    } else if (keyword === "Rarity") {
      const all: string[] = text.match(/Normal|Magic|Rare|Unique/g) ?? [];
      const any = NON_UNIQUE.every((text) => all.includes(text));
      rule.rarities = any ? [] : all;
    } else if (has(RANGES, keyword)) {
      const key = RANGES[keyword];
      rule.ranges[key] = narrow(rule.ranges[key] ?? {}, text);
    } else if (has(FLAGS, keyword)) {
      if (/True/.test(text)) {
        flag(FLAGS[keyword]);
      }
    } else if (has(PRESENT, keyword)) {
      flag(PRESENT[keyword]);
    }
  }

  return rule;
}
