import { readVisuals } from "./visuals";
import {
  isVisualKeyword,
  type BlockAction,
  type BodyLine,
  type BuildDefence,
  type FilterBlock,
  type FilterDocument,
  type FilterItem,
  type FilterVisuals,
} from "./types";

export interface SimulationResult {
  /** Bloco que decidiu (o primeiro sem Continue que casou), ou null. */
  decidedBy: FilterBlock | null;
  /** Blocos com Continue que casaram antes, em ordem. */
  continued: FilterBlock[];
  action: "Show" | "Hide" | "Minimal";
  /** Visual final, mesclado (readVisuals de cada bloco, campo a campo). */
  visuals: FilterVisuals;
  /** Palavras-chave de condição que o simulador não sabe avaliar e tratou como verdadeiras, sem repetição. */
  unevaluated: string[];
}

const RARITIES = ["Normal", "Magic", "Rare", "Unique"];
const OPERATOR = /^(==|=|!=|!|<=|>=|<|>)\s*/;

/** Linhas de ação que não são condição (não entram em `unevaluated`). */
const NON_CONDITIONS = new Set([
  "Continue",
  "SetFontSize",
  "SetTextColor",
  "SetBorderColor",
  "SetBackgroundColor",
  "PlayAlertSoundPositional",
  "CustomAlertSound",
  "CustomAlertSoundOptional",
]);

function isAction(keyword: string): boolean {
  return NON_CONDITIONS.has(keyword) || isVisualKeyword(keyword);
}

interface Condition {
  op: string;
  values: string[];
}

function parseCondition(text: string): Condition {
  const rest = text.trim().replace(/^\S+\s*/, "");
  const operation = rest.match(OPERATOR)?.[1] ?? "";
  const body = rest.replace(OPERATOR, "");
  const values = [...body.matchAll(/"([^"]*)"|(\S+)/g)].map(
    (match) => match[1] ?? match[2],
  );
  return { op: operation, values };
}

function compare(text: string, value: number, amount: number): boolean {
  switch (text) {
    case "<":
      return value < amount;
    case "<=":
      return value <= amount;
    case ">":
      return value > amount;
    case ">=":
      return value >= amount;
    case "!":
    case "!=":
      return value !== amount;
    default:
      return value === amount;
  }
}

function matchText(
  value: string,
  { op: operation, values }: Condition,
): boolean {
  const lowered = value.toLowerCase();
  const exact = operation === "==" || operation === "!=";
  const hit = values.some((value) => {
    const text = value.toLowerCase();
    return exact ? lowered === text : lowered.includes(text);
  });
  return operation === "!" || operation === "!=" ? !hit : hit;
}

function matchNumber(
  value: number,
  { op: operation, values }: Condition,
): boolean {
  const nums = values.map(Number).filter(Number.isFinite);

  if (nums.length === 0) {
    return true;
  }

  if (operation === "!" || operation === "!=") {
    return nums.every((num) => value !== num);
  }

  if (operation === "" || operation === "=" || operation === "==") {
    return nums.some((num) => value === num);
  }

  return compare(operation, value, nums[0]);
}

function matchRarity(value: string, cond: Condition): boolean {
  const idx = RARITIES.indexOf(value);
  const nums = cond.values.map((value) => RARITIES.indexOf(value));

  if (nums.some((num) => num < 0)) {
    return true;
  }

  return matchNumber(idx, { op: cond.op, values: nums.map(String) });
}

function matchBool(value: boolean, { values }: Condition): boolean {
  return values.some((text) => text.toLowerCase() === String(value));
}

const NUMERIC: Record<string, keyof FilterItem> = {
  AreaLevel: "areaLevel",
  ItemLevel: "itemLevel",
  Quality: "quality",
  Sockets: "sockets",
  StackSize: "stackSize",
  Width: "width",
  Height: "height",
  WaystoneTier: "waystoneTier",
  GemLevel: "gemLevel",
};
/** O texto do item só cita qualidade e encaixes quando ele tem. */
const ZERO_WHEN_ABSENT = new Set(["Quality", "Sockets"]);
const DEFENCE: Record<string, BuildDefence> = {
  BaseArmour: "armour",
  BaseEvasion: "evasion",
  BaseEnergyShield: "energyShield",
};
const BOOLEAN: Record<string, keyof FilterItem> = {
  Corrupted: "corrupted",
  Mirrored: "mirrored",
  Identified: "identified",
};

/**
 * Marcas que o item de entrada não carrega e que consideramos ausentes
 * (`TwiceCorrupted True` não casa, `False` casa). Sem isso, qualquer item cairia
 * nos blocos de "duas vezes corrompido" só por serem condições desconhecidas.
 */
const ABSENT_FLAGS = new Set([
  "TwiceCorrupted",
  "IsVaalUnique",
  "HasVaalUniqueMod",
  "AnyEnchantment",
  "AlwaysShow",
]);

/** `true`/`false` se a palavra é avaliável; `null` se o simulador não a conhece. */
function evalLine(line: BodyLine, item: FilterItem): boolean | null {
  const cond = parseCondition(line.text);
  const keyword = line.keyword;

  if (keyword === "Class") {
    return matchText(item.itemClass, cond);
  }

  if (keyword === "BaseType") {
    return matchText(item.baseType, cond);
  }

  if (keyword === "Rarity") {
    return matchRarity(item.rarity, cond);
  }

  if (keyword in NUMERIC) {
    const value =
      (item[NUMERIC[keyword]] as number | undefined) ??
      (ZERO_WHEN_ABSENT.has(keyword) ? 0 : undefined);
    return value === undefined ? false : matchNumber(value, cond);
  }

  if (keyword in DEFENCE && item.baseDefences) {
    return matchNumber(item.baseDefences[DEFENCE[keyword]] ?? 0, cond);
  }

  if (keyword in BOOLEAN) {
    const flag = item[BOOLEAN[keyword]] as boolean | undefined;
    return flag === undefined ? false : matchBool(flag, cond);
  }

  if (ABSENT_FLAGS.has(keyword)) {
    return !matchBool(true, cond);
  }

  // Só item não identificado tem tier; num identificado a condição nunca vale.
  if (keyword === "UnidentifiedItemTier" && item.identified === true) {
    return false;
  }

  return null;
}

/** Casa o bloco; `unknown` recebe as palavras de condição que não sabemos avaliar. */
function blockMatches(
  block: FilterBlock,
  item: FilterItem,
  unknown: string[],
): boolean {
  for (const line of block.lines) {
    if (line.commented || isAction(line.keyword)) {
      continue;
    }

    const flag = evalLine(line, item);

    if (flag === null) {
      unknown.push(line.keyword);
    } else if (!flag) {
      return false;
    }
  }

  return true;
}

function hasContinue(block: FilterBlock): boolean {
  return block.lines.some(
    (line) => !line.commented && line.keyword === "Continue",
  );
}

function mergeVisuals(into: FilterVisuals, from: FilterVisuals): void {
  for (const [key, value] of Object.entries(from)) {
    if (value !== undefined) {
      (into as Record<string, unknown>)[key] = value;
    }
  }
}

export function simulateItem(
  doc: FilterDocument,
  item: FilterItem,
): SimulationResult {
  const continued: FilterBlock[] = [];
  const visuals: FilterVisuals = {};
  const unevaluated = new Set<string>();
  let decidedBy: FilterBlock | null = null;
  let action: BlockAction = "Show";

  for (const entry of doc.items) {
    if (entry.kind !== "block" || entry.commented) {
      continue;
    }

    const unknown: string[] = [];

    if (!blockMatches(entry, item, unknown)) {
      continue;
    }

    unknown.forEach((key) => unevaluated.add(key));
    mergeVisuals(visuals, readVisuals(entry.lines));

    if (hasContinue(entry)) {
      continued.push(entry);
      continue;
    }

    decidedBy = entry;
    action = entry.action;
    break;
  }

  return {
    decidedBy,
    continued,
    action,
    visuals,
    unevaluated: [...unevaluated],
  };
}
