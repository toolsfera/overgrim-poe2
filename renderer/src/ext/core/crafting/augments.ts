import type { Result } from "neverthrow";
import {
  FieldError,
  asObject,
  optionalNumber,
  optionalString,
  readJson,
  requiredString,
  type JsonReadError,
} from "../shared/json-reader";

/**
 * Runas, núcleos de alma, ídolos e afins ("aumentos"): o que cada um dá em cada
 * tipo de peça. Dados do PoB (`augments.json`); textos em inglês, traduzidos na
 * tela pelos dados do EE2.
 */
export interface Augment {
  name: string;
  /** Rune, SoulCore, Idol, AbyssalEye, CongealedMist. */
  type: string;
  level: number;
  limit: number | null;
  limitId: string | null;
  /** Preso ao encaixe: não sai mais da peça. */
  bound: boolean;
  slots: AugmentSlotEffect[];
}

export interface AugmentSlotEffect {
  /** Chave do PoB: genérica (`weapon`, `caster`, `armour`) ou a peça (`helmet`, `bow`...). */
  slot: string;
  lines: string[];
  /** Efeito vinculado, que só vale em certas condições (ver o Ídolo da Raposa). */
  bonded: string[];
}

export const AUGMENT_GROUP_IDS = [
  "attack",
  "caster",
  "armour",
  "offhand",
] as const;
export type AugmentGroupId = (typeof AUGMENT_GROUP_IDS)[number];

/** Peças específicas de cada grupo, na ordem em que aparecem na célula. */
export const AUGMENT_GROUP_SLOTS: Record<AugmentGroupId, readonly string[]> = {
  attack: [
    "one hand mace",
    "two hand mace",
    "spear",
    "quarterstaff",
    "sword",
    "one hand sword",
    "two hand sword",
    "dagger",
    "bow",
    "crossbow",
    "talisman",
    "trap",
  ],
  caster: ["wand", "staff", "sceptre"],
  armour: ["helmet", "body armour", "gloves", "boots"],
  offhand: ["targe", "buckler", "crest shield", "tower shield", "focus"],
};

/**
 * Chaves genéricas do PoB e os grupos que cobrem. `armour` vale também para
 * escudos e foco (o EE2 lista essas classes no efeito de armadura das runas).
 */
const GENERIC_SLOTS: Record<string, readonly AugmentGroupId[]> = {
  weapon: ["attack"],
  caster: ["caster"],
  armour: ["armour", "offhand"],
};

/** Os quatro escudos juntos viram "Escudos" na tela. */
export const SHIELD_SLOTS = [
  "targe",
  "buckler",
  "crest shield",
  "tower shield",
];

export interface AugmentCellLine {
  /** Peças desta linha; vazio = o grupo todo (ou "as demais", se houver outras linhas). */
  slots: string[];
  lines: string[];
  bonded: string[];
}

function groupOf(slot: string): AugmentGroupId | undefined {
  return AUGMENT_GROUP_IDS.find((group) =>
    AUGMENT_GROUP_SLOTS[group].includes(slot),
  );
}

const sameEffect = (
  left: AugmentSlotEffect | AugmentCellLine,
  right: typeof left,
) =>
  left.lines.join("\n") === right.lines.join("\n") &&
  left.bonded.join("\n") === right.bonded.join("\n");

/**
 * O que o aumento faz em cada grupo de colunas. Peça específica sem linhas (ou
 * sem vinculado) herda o do genérico do grupo, como o PoB guarda as variações:
 * a Runa Robusta Menor lista o vinculado da varinha à parte.
 */
export function augmentCells(
  augment: Augment,
): Record<AugmentGroupId, AugmentCellLine[]> {
  const cells = {
    attack: [],
    caster: [],
    armour: [],
    offhand: [],
  } as Record<AugmentGroupId, AugmentCellLine[]>;

  const generic = new Map<AugmentGroupId, AugmentSlotEffect>();

  for (const effect of augment.slots) {
    for (const group of GENERIC_SLOTS[effect.slot] ?? []) {
      generic.set(group, effect);
    }
  }

  for (const [group, effect] of generic) {
    cells[group].push({
      slots: [],
      lines: effect.lines,
      bonded: effect.bonded,
    });
  }

  for (const effect of augment.slots) {
    const group = groupOf(effect.slot);

    if (!group) {
      continue;
    }

    const base = generic.get(group);
    const line: AugmentCellLine = {
      slots: [effect.slot],
      lines: effect.lines.length ? effect.lines : (base?.lines ?? []),
      bonded: effect.bonded.length ? effect.bonded : (base?.bonded ?? []),
    };

    // Igual ao genérico: nada a acrescentar.
    if (base && sameEffect(line, base)) {
      continue;
    }

    const same = cells[group].find(
      (cell) => cell.slots.length && sameEffect(cell, line),
    );

    if (same) {
      same.slots.push(effect.slot);
    } else {
      cells[group].push(line);
    }
  }

  for (const group of AUGMENT_GROUP_IDS) {
    const order = AUGMENT_GROUP_SLOTS[group];

    for (const line of cells[group]) {
      line.slots.sort(
        (left, right) => order.indexOf(left) - order.indexOf(right),
      );
    }
  }

  return cells;
}

/** O que vale numa peça só: a linha dela ou, sem ela, a genérica do grupo. */
export function augmentCellForSlot(
  cell: AugmentCellLine[],
  slot: string,
): AugmentCellLine[] {
  const line =
    cell.find((line) => line.slots.includes(slot)) ??
    cell.find((line) => !line.slots.length);
  return line ? [{ ...line, slots: [] }] : [];
}

/**
 * Peças do grupo que a linha genérica cobre: as que nenhuma outra linha da
 * célula lista. Armas de ataque têm classes demais para listar: undefined.
 */
export function genericSlots(
  group: AugmentGroupId,
  cell: AugmentCellLine[],
): string[] | undefined {
  if (group === "attack") {
    return undefined;
  }

  const listed = new Set(cell.flatMap((line) => line.slots));
  return AUGMENT_GROUP_SLOTS[group].filter((text) => !listed.has(text));
}

export const AUGMENT_SECTION_IDS = [
  "rune",
  "runeSpecial",
  "soulCore",
  "idol",
  "ancient",
  "bound",
  "legacy",
  "other",
] as const;
export type AugmentSectionId = (typeof AUGMENT_SECTION_IDS)[number];

/** Seção do guia: runas comuns, runas únicas, núcleos, ídolos, ancestrais... */
export function augmentSection(augment: Augment): AugmentSectionId {
  if (augment.limitId === "AncientAugment") {
    return "ancient";
  }

  if (augment.limitId?.startsWith("AldursLegacy")) {
    return "legacy";
  }

  if (augment.type === "SoulCore") {
    return "soulCore";
  }

  if (augment.type === "Idol") {
    return "idol";
  }

  if (augment.type === "Rune") {
    if (augment.bound) {
      return "bound";
    }

    if (augment.limit) {
      return "runeSpecial";
    }

    // Itens que criam ou melhoram runas (Legado de Aldur) não são runas comuns.
    return augment.name.endsWith(" Rune") ? "rune" : "other";
  }

  return "other";
}

const TIERS = ["Lesser ", "", "Greater ", "Perfect "];

/** "Greater Iron Rune" → família "Iron Rune", versão 2 (de 0 a 3). */
export function runeTier(name: string): { family: string; tier: number } {
  for (let tier = TIERS.length - 1; tier > 0; tier--) {
    const prefix = TIERS[tier];

    if (prefix && name.startsWith(prefix)) {
      return { family: name.slice(prefix.length), tier };
    }
  }

  if (name.startsWith(TIERS[0])) {
    return { family: name.slice(TIERS[0].length), tier: 0 };
  }

  return { family: name, tier: 1 };
}

/**
 * Seções na ordem do guia. Runas comuns por família e versão (menor, normal,
 * maior, perfeita); o resto por nível e nome.
 */
export function augmentSections(
  augments: Augment[],
): Array<{ id: AugmentSectionId; augments: Augment[] }> {
  return AUGMENT_SECTION_IDS.map((id) => {
    const list = augments.filter((augment) => augmentSection(augment) === id);

    if (id === "rune") {
      list.sort((left, right) => {
        const leftTier = runeTier(left.name);
        const rightTier = runeTier(right.name);
        return (
          leftTier.family.localeCompare(rightTier.family) ||
          leftTier.tier - rightTier.tier
        );
      });
    } else {
      list.sort(
        (left, right) =>
          left.level - right.level || left.name.localeCompare(right.name),
      );
    }

    return { id, augments: list };
  }).filter((text) => text.augments.length);
}

/**
 * Linha de stat em inglês do PoB → referência do EE2 ("# to maximum Life"),
 * números e se o texto começa com "+". O EE2 guarda a referência sem o "+".
 */
export function englishStatRef(line: string): {
  ref: string;
  values: string[];
  plus: boolean;
} {
  const plus = line.startsWith("+");
  // "-20% to all..." fica no EE2 como "#% to all..." com valor negativo.
  const minus = /^-\d/.test(line);
  const body = plus || minus ? line.slice(1) : line;
  const values: string[] = [];
  // Faixa do PoB ("(5-8)") é um valor só, mostrado como está.
  const ref = body.replace(
    /\(\d+(?:\.\d+)?-\d+(?:\.\d+)?\)|\d+(?:\.\d+)?/g,
    (match) => {
      values.push(match);
      return "#";
    },
  );

  if (minus && values.length) {
    values[0] = `-${values[0]}`;
  }

  return { ref, values, plus };
}

/**
 * Referências para tentar, em ordem. "reduced"/"less" ficam no EE2 como o
 * texto negado de "increased"/"more", então também se tenta a forma positiva.
 */
export function statRefVariants(
  ref: string,
): Array<{ ref: string; negate: boolean }> {
  const out = [{ ref, negate: false }];

  if (/\breduced\b/.test(ref)) {
    out.push({ ref: ref.replace(/\breduced\b/, "increased"), negate: true });
  }

  if (/\bless\b/.test(ref)) {
    out.push({ ref: ref.replace(/\bless\b/, "more"), negate: true });
  }

  return out;
}

/** Preenche cada "#" com um valor; undefined se a quantidade não bate. */
export function fillValues(
  template: string,
  values: string[],
  plus: boolean,
): string | undefined {
  if (template.split("#").length - 1 !== values.length) {
    return undefined;
  }

  let i = 0;
  const text = template.replace(/#/g, () => values[i++]);
  return plus && !text.startsWith("+") ? `+${text}` : text;
}

export function parseAugments(json: string): Result<Augment[], JsonReadError> {
  return readJson(json, (raw) => {
    const root = asObject(raw, "$");

    if (!Array.isArray(root.augments)) {
      throw new FieldError("$.augments", "array");
    }

    return root.augments.map((left, i) => {
      const path = `$.augments[${i}]`;
      const obj = asObject(left, path);

      if (!Array.isArray(obj.slots)) {
        throw new FieldError(`${path}.slots`, "array");
      }

      return {
        name: requiredString(obj, "name", path),
        type: requiredString(obj, "type", path),
        level: optionalNumber(obj, "level", path) ?? 0,
        limit: optionalNumber(obj, "limit", path) ?? null,
        limitId: optionalString(obj, "limitId", path) ?? null,
        bound: obj.bound === true,
        slots: obj.slots.map((slot, index) => {
          const text = `${path}.slots[${index}]`;
          const object = asObject(slot, text);
          return {
            slot: requiredString(object, "slot", text),
            lines: stringList(object.lines, `${text}.lines`),
            bonded: stringList(object.bonded, `${text}.bonded`),
          };
        }),
      };
    });
  });
}

function stringList(raw: unknown, path: string): string[] {
  if (!Array.isArray(raw) || raw.some((value) => typeof value !== "string")) {
    throw new FieldError(path, "string[]");
  }

  return raw as string[];
}
