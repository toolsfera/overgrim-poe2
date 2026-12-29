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
  const op = rest.match(OPERATOR)?.[1] ?? "";
  const body = rest.replace(OPERATOR, "");
  const values = [...body.matchAll(/"([^"]*)"|(\S+)/g)].map(
    (m) => m[1] ?? m[2],
  );
  return { op, values };
}

function compare(op: string, a: number, b: number): boolean {
  switch (op) {
    case "<":
      return a < b;
    case "<=":
      return a <= b;
    case ">":
      return a > b;
    case ">=":
      return a >= b;
    case "!":
    case "!=":
      return a !== b;
    default:
      return a === b;
  }
}

function matchText(value: string, { op, values }: Condition): boolean {
  const v = value.toLowerCase();
  const exact = op === "==" || op === "!=";
  const hit = values.some((x) => {
    const w = x.toLowerCase();
    return exact ? v === w : v.includes(w);
  });
  return op === "!" || op === "!=" ? !hit : hit;
}

function matchNumber(value: number, { op, values }: Condition): boolean {
  const nums = values.map(Number).filter(Number.isFinite);

  if (nums.length === 0) {
    return true;
  }

  if (op === "!" || op === "!=") {
    return nums.every((n) => value !== n);
  }

  if (op === "" || op === "=" || op === "==") {
    return nums.some((n) => value === n);
  }

  return compare(op, value, nums[0]);
}

function matchRarity(value: string, cond: Condition): boolean {
  const idx = RARITIES.indexOf(value);
  const nums = cond.values.map((v) => RARITIES.indexOf(v));

  if (nums.some((n) => n < 0)) {
    return true;
  }

  return matchNumber(idx, { op: cond.op, values: nums.map(String) });
}

function matchBool(value: boolean, { values }: Condition): boolean {
  return values.some((v) => v.toLowerCase() === String(value));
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
  const kw = line.keyword;

  if (kw === "Class") {
    return matchText(item.itemClass, cond);
  }

  if (kw === "BaseType") {
    return matchText(item.baseType, cond);
  }

  if (kw === "Rarity") {
    return matchRarity(item.rarity, cond);
  }

  if (kw in NUMERIC) {
    const v =
      (item[NUMERIC[kw]] as number | undefined) ??
      (ZERO_WHEN_ABSENT.has(kw) ? 0 : undefined);
    return v === undefined ? false : matchNumber(v, cond);
  }

  if (kw in DEFENCE && item.baseDefences) {
    return matchNumber(item.baseDefences[DEFENCE[kw]] ?? 0, cond);
  }

  if (kw in BOOLEAN) {
    const v = item[BOOLEAN[kw]] as boolean | undefined;
    return v === undefined ? false : matchBool(v, cond);
  }

  if (ABSENT_FLAGS.has(kw)) {
    return !matchBool(true, cond);
  }

  // Só item não identificado tem tier; num identificado a condição nunca vale.
  if (kw === "UnidentifiedItemTier" && item.identified === true) {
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

    const r = evalLine(line, item);

    if (r === null) {
      unknown.push(line.keyword);
    } else if (!r) {
      return false;
    }
  }

  return true;
}

function hasContinue(block: FilterBlock): boolean {
  return block.lines.some((l) => !l.commented && l.keyword === "Continue");
}

function mergeVisuals(into: FilterVisuals, from: FilterVisuals): void {
  for (const [k, v] of Object.entries(from)) {
    if (v !== undefined) {
      (into as Record<string, unknown>)[k] = v;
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

    unknown.forEach((k) => unevaluated.add(k));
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
