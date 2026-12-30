import { lineValue } from "./item-compare";
import type {
  CharacterSnapshot,
  CharacterStats,
  EquipmentSlot,
  SnapshotItem,
} from "./types";

/**
 * Peças que o jogador trocou depois de importar a build no PoB. Cada uma entra no lugar da
 * peça do PoB até ele ser importado de novo: aí o lugar muda no arquivo e a troca sai.
 */
export interface WornItem {
  item: SnapshotItem;
  /** Nome no idioma do jogo, para a tela. */
  label: string;
  at: number;
  /** Assinatura da peça que o PoB tinha neste lugar quando a troca foi feita. */
  pob: string;
  /** Arma de duas mãos: a mão secundária fica vazia. */
  clearsOffhand?: boolean;
  /** Troca que esta tirou do lugar; volta se a peça for para o outro anel. */
  replaced?: WornItem;
}

type ItemContent = Omit<SnapshotItem, "slot">;

function signature(item: ItemContent | undefined): string {
  return item
    ? JSON.stringify([
        item.rarity,
        item.name,
        item.baseType,
        item.implicits,
        item.mods,
      ])
    : "";
}

const inSlot = (items: readonly SnapshotItem[], slot: EquipmentSlot) =>
  items.find((item) => item.slot === slot);

export function pobSignature(
  pobItems: readonly SnapshotItem[],
  slot: EquipmentSlot,
): string {
  return signature(inSlot(pobItems, slot));
}

/** As trocas que ainda valem: o PoB continua com a mesma peça no lugar. */
export function activeWorn(
  worn: readonly WornItem[],
  pobItems: readonly SnapshotItem[],
): WornItem[] {
  return worn.filter(
    (item) => item.pob === pobSignature(pobItems, item.item.slot),
  );
}

/**
 * Põe a peça na build. Com dois lugares possíveis (anéis), usa o vazio, depois o que ainda
 * tem a peça do PoB, depois o trocado há mais tempo. A mesma peça de novo vai para o outro.
 */
export function placeWorn(
  worn: readonly WornItem[],
  pobItems: readonly SnapshotItem[],
  slots: readonly EquipmentSlot[],
  piece: Pick<WornItem, "label" | "at" | "clearsOffhand"> & {
    item: ItemContent;
  },
): { worn: WornItem[]; placed: WornItem } {
  const active = activeWorn(worn, pobItems);
  const entry = (slot: EquipmentSlot) =>
    active.find((item) => item.item.slot === slot);
  const same = active.find(
    (item) =>
      slots.includes(item.item.slot) &&
      signature(item.item) === signature(piece.item),
  );

  let slot: EquipmentSlot;

  if (same) {
    slot = slots[(slots.indexOf(same.item.slot) + 1) % slots.length];
  } else {
    slot =
      slots.find((slot) => !entry(slot) && !inSlot(pobItems, slot)) ??
      slots.find((slot) => !entry(slot)) ??
      [...slots].sort((left, right) => entry(left)!.at - entry(right)!.at)[0];
  }

  const moved = same && same.item.slot !== slot ? same : undefined;
  const old = entry(slot);
  const placed: WornItem = {
    ...piece,
    item: { ...piece.item, slot },
    pob: pobSignature(pobItems, slot),
    replaced: old && !same ? { ...old, replaced: undefined } : undefined,
  };
  const rest = active.filter(
    (item) => item !== moved && item.item.slot !== slot,
  );

  if (moved && old) {
    // As duas peças trocadas: elas invertem de lugar.
    const back = moved.item.slot;
    rest.push({
      ...old,
      item: { ...old.item, slot: back },
      pob: pobSignature(pobItems, back),
      replaced: undefined,
    });
  } else if (moved?.replaced) {
    rest.push(moved.replaced);
  }

  return { worn: [...rest, placed], placed };
}

/** O personagem com as peças trocadas, e os números que dá para estimar sem o PoB. */
export function applyWorn(
  character: CharacterSnapshot,
  worn: readonly WornItem[],
): CharacterSnapshot {
  let { items, stats } = character;

  for (const { item, clearsOffhand } of worn) {
    const out = [
      inSlot(items, item.slot),
      clearsOffhand ? inSlot(items, "weapon2") : undefined,
    ].filter((i): i is SnapshotItem => i !== undefined);
    stats = estimateStats(stats, out, item);
    items = [...items.filter((i) => !out.includes(i)), item];
  }

  return { ...character, items, stats };
}

const CAP = 75;
/** Stat de outro alvo, e não do personagem. */
const OTHER_TARGET = /\b(?:Allies|Minions|Enemies|Companions?|Totems)\b/;
const RESIST =
  /to (?:all (Elemental) Resistances|(\w+)(?: and (\w+))? Resistances?)$/;
const ATTRIBUTE =
  /to (?:(all) Attributes|(Strength|Dexterity|Intelligence)(?: and (\w+))?)$/;

type Totals = Record<string, number>;

/** O que uma peça soma direto no personagem. Mods com condição ("while...") ficam de fora. */
function totalsOf(item: SnapshotItem): Totals {
  const totals: Totals = {
    energyShield: item.energyShield ?? 0,
    spirit: item.spirit ?? 0,
  };
  const add = (key: string, value: number) =>
    (totals[key] = (totals[key] ?? 0) + value);

  for (const line of [...(item.implicits ?? []), ...(item.mods ?? [])]) {
    if (OTHER_TARGET.test(line)) {
      continue;
    }

    const value = lineValue(line);
    const resist = RESIST.exec(line);

    if (resist) {
      const names = resist[1]
        ? ["Fire", "Cold", "Lightning"]
        : [resist[2], resist[3]];

      for (const name of names) {
        if (name) {
          add(`${name.toLowerCase()}Resist`, value);
        }
      }

      continue;
    }

    const attribute = ATTRIBUTE.exec(line);

    if (attribute) {
      const names = attribute[1]
        ? ["Strength", "Dexterity", "Intelligence"]
        : [attribute[2], attribute[3]];

      for (const name of names) {
        if (name) {
          add(name.toLowerCase(), value);
        }
      }

      continue;
    }

    if (/to maximum Life$/.test(line)) {
      add("life", value);
    }

    // Na armadura e no cetro o valor da peça já inclui estes mods.
    if (/to maximum Energy Shield$/.test(line) && !item.energyShield) {
      add("energyShield", value);
    }

    if (/to Spirit$/.test(line) && !item.spirit) {
      add("spirit", value);
    }
  }

  return totals;
}

const RESISTS = ["fire", "cold", "lightning", "chaos"] as const;
const PLAIN = [
  "life",
  "energyShield",
  "spirit",
  "strength",
  "dexterity",
  "intelligence",
] as const;

/**
 * Soma a diferença entre as peças. É uma estimativa: os aumentos em % da árvore não entram,
 * e stat que o PoB não informou continua sem valor.
 */
export function estimateStats(
  stats: CharacterStats,
  removed: readonly SnapshotItem[],
  added: SnapshotItem,
): CharacterStats {
  const out = { ...stats };
  const plus = totalsOf(added);
  const minus = removed.map(totalsOf);
  const delta = (key: string) =>
    Math.round(
      (plus[key] ?? 0) -
        minus.reduce((total, totals) => total + (totals[key] ?? 0), 0),
    );

  for (const key of PLAIN) {
    const value = out[key];

    if (value !== undefined) {
      out[key] = Math.max(0, value + delta(key));
    }
  }

  if (out.spiritUnreserved !== undefined) {
    out.spiritUnreserved += delta("spirit");
  }

  for (const element of RESISTS) {
    const key = `${element}Resist` as const;
    const overKey = `${element}ResistOverCap` as const;
    const value = out[key];

    if (value === undefined) {
      continue;
    }

    const cap = Math.max(CAP, value);
    const change = delta(key);

    // No limite e sem saber a sobra: perder um pouco pode não mudar nada.
    if (out[overKey] === undefined && value >= cap && change < 0) {
      continue;
    }

    const total = value + (out[overKey] ?? 0) + change;
    out[key] = Math.min(cap, total);

    if (out[overKey] !== undefined) {
      out[overKey] = Math.max(0, total - cap);
    }
  }

  return out;
}
