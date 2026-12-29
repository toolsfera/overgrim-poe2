import {
  ItemCategory,
  ItemRarity,
  itemIsModifiable,
  type ParsedItem,
} from "@/parser";
import { ModifierType } from "@/parser/modifiers";
import { itemLines, modLabel } from "./rare-input";
import { itemTitle } from "./item-title";

const NUMBER = String.raw`(\d+(?:[.,]\d+)?)`;
const RECOVERY = new RegExp(
  `^(?:Recovers?|Recupera) ${NUMBER} (Life|Mana|(?:de )?Vida|de Mana)(?: (?:over|em|ao longo de|por) ${NUMBER} (?:Seconds?|Segundos?))?`,
  "i",
);
const DURATION = new RegExp(
  `^(?:Lasts|Dura) ${NUMBER} (?:Seconds?|Segundos?)`,
  "i",
);
const COST =
  /^(?:Consumes|Consome) (\d+) (?:of|de) (\d+) (?:Charges?|Cargas?)\b/i;

function decimal(value: string | undefined) {
  return value === undefined ? undefined : Number(value.replace(",", "."));
}

function chargedItemProperties(lines: readonly string[]) {
  const plain = lines.map((line) => line.replace(/\s*\([^)]*\)/g, ""));
  const recovery = plain.map((line) => RECOVERY.exec(line)).find(Boolean);
  const duration = plain.map((line) => DURATION.exec(line)).find(Boolean);
  const charges = plain.map((line) => COST.exec(line)).find(Boolean);
  return {
    resource: recovery?.[2].toLowerCase().endsWith("mana")
      ? "mana"
      : recovery
        ? "life"
        : undefined,
    recovery: decimal(recovery?.[1]),
    duration: decimal(recovery?.[3] ?? duration?.[1]),
    cost: decimal(charges?.[1]),
    capacity: decimal(charges?.[2]),
  } as const;
}

const INSTANT = "#% of Recovery applied Instantly";
const PASSIVE_CHARGES = "Gains # Charges per Second";

const FLASK_AFFIXES = new Set([
  INSTANT,
  PASSIVE_CHARGES,
  "Instant Recovery",
  "#% increased Amount Recovered",
  "#% increased Life Recovered",
  "#% increased Mana Recovered",
  "#% increased Recovery rate",
  "#% more Recovery if used while on Low Life",
  "#% more Recovery if used while on Low Mana",
]);
const CHARM_AFFIXES = new Set([
  "#% increased Duration",
  "Recover # Life when Used",
  "Recover # Mana when Used",
  "Also grants # Guard",
]);
const CHARGE_AFFIXES = new Set([
  PASSIVE_CHARGES,
  "#% increased Charges",
  "#% increased Charges gained",
  "#% increased Charges per use",
]);

export function isChargedItem(item: ParsedItem) {
  return (
    item.category === ItemCategory.Flask || item.category === ItemCategory.Charm
  );
}

export function chargedItemOf(item: ParsedItem) {
  if (!isChargedItem(item) || item.isUnidentified) {
    return undefined;
  }

  const charm = item.category === ItemCategory.Charm;
  const base = item.info.unique?.base ?? item.info.refName;
  const unique = item.rarity === ItemRarity.Unique;
  const properties = item.chargedItemProperties ?? [];
  const stats = chargedItemProperties(properties);
  const resource =
    stats.resource ??
    (/Mana Flask$/.test(base)
      ? "mana"
      : /Life Flask$/.test(base)
        ? "life"
        : undefined);
  const lines = itemLines(item);
  const mods = item.newMods.filter(
    (mod) => mod.info.type !== ModifierType.Pseudo,
  );
  const rolled = mods.filter(
    (mod) =>
      mod.info.type === ModifierType.Explicit ||
      mod.info.type === ModifierType.Fractured,
  );
  const allStats = mods.flatMap((mod) => mod.stats);
  const rollOf = (ref: string) =>
    allStats.find(({ stat }) => stat.ref === ref)?.roll?.value;
  const instant = allStats.some(({ stat }) => stat.ref === "Instant Recovery")
    ? 100
    : rollOf(INSTANT);
  const craftable = !unique && !item.isUnmodifiable && itemIsModifiable(item);
  const openAffixes =
    craftable &&
    item.unknownModifiers.length === 0 &&
    (item.rarity === ItemRarity.Normal || item.rarity === ItemRarity.Magic)
      ? Math.max(0, 2 - rolled.length)
      : undefined;

  return {
    key: charm ? `charm:${base}` : resource ? `flask:${resource}` : undefined,
    name: itemTitle(item).name,
    charm,
    unique,
    properties,
    craftable,
    openAffixes,
    metrics: {
      recovery: stats.recovery,
      duration: instant === 100 ? undefined : stats.duration,
      cost: stats.cost,
      capacity: stats.capacity,
      uses:
        stats.cost && stats.capacity !== undefined
          ? Math.floor(stats.capacity / stats.cost)
          : undefined,
      instant,
      passive: rollOf(PASSIVE_CHARGES),
      chargesGained: rollOf("#% increased Charges gained"),
      lifeOnUse: rollOf("Recover # Life when Used"),
      manaOnUse: rollOf("Recover # Mana when Used"),
      guard: rollOf("Also grants # Guard"),
    },
    mods: mods
      .filter((mod) => mod.stats.length)
      .map((mod) => ({
        label: modLabel(mod, lines),
        tier: mod.info.tier,
        useful:
          rolled.includes(mod) &&
          mod.stats.some(({ stat, roll }) => {
            const relevant =
              CHARGE_AFFIXES.has(stat.ref) ||
              (charm ? CHARM_AFFIXES : FLASK_AFFIXES).has(stat.ref);
            return relevant && (!roll || stat.better * roll.value > 0);
          }),
      })),
    unknownMods: item.unknownModifiers.map((mod) => mod.text),
  };
}

export type ChargedItem = NonNullable<ReturnType<typeof chargedItemOf>>;
export type ChargeMetric = keyof ChargedItem["metrics"];

export function compareChargedItems(
  current: ChargedItem,
  candidate: ChargedItem,
) {
  const properties: ChargeMetric[] = [
    "recovery",
    "duration",
    "cost",
    "capacity",
    "uses",
  ];
  const bonuses: ChargeMetric[] = [
    "instant",
    "passive",
    "chargesGained",
    "lifeOnUse",
    "manaOnUse",
    "guard",
  ];
  const rows = [...properties, ...bonuses].flatMap((key) => {
    const defaultValue =
      bonuses.includes(key) &&
      !current.unknownMods.length &&
      !candidate.unknownMods.length
        ? 0
        : undefined;
    const before = current.metrics[key] ?? defaultValue;
    const after = candidate.metrics[key] ?? defaultValue;

    if (
      before === undefined ||
      after === undefined ||
      (defaultValue === 0 && before === 0 && after === 0)
    ) {
      return [];
    }

    const lowerIsBetter =
      key === "cost" || (key === "duration" && !candidate.charm);
    return [
      {
        key,
        before,
        after,
        change: Math.sign((after - before) * (lowerIsBetter ? -1 : 1)),
      },
    ];
  });
  const gains = rows.some(({ change }) => change > 0);
  const losses = rows.some(({ change }) => change < 0);
  const verdict =
    current.key !== candidate.key
      ? "different_effect"
      : !rows.length || current.unique || candidate.unique
        ? "review"
        : gains && losses
          ? "mixed"
          : gains
            ? "better"
            : losses
              ? "worse"
              : "even";
  return { rows, verdict };
}
