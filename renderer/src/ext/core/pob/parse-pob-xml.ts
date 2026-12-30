import { err, ok, type Result } from "neverthrow";
import { gemIdFromMetadataPath } from "../build-plan/parse-build-plan";
import type {
  CharacterSnapshot,
  CharacterStats,
  EquipmentSlot,
  SnapshotItem,
  SnapshotSkill,
} from "../build-checker/types";
import {
  childNamed,
  childrenNamed,
  parseXml,
  type XmlElement,
} from "../shared/mini-xml";

/**
 * Lê o XML salvo pelo Path of Building (PoE2) e devolve o personagem.
 * Aceita as variações conhecidas do formato: raiz `PathOfBuilding` ou `PathOfBuilding2`,
 * gemas direto em `Skills` ou dentro de `SkillSet`, slots direto em `Items` ou em `ItemSet`.
 */
export function parsePobXml(xml: string): Result<CharacterSnapshot, string> {
  const parsed = parseXml(xml);

  if (parsed.isErr()) {
    return err(`invalid XML: ${parsed.error}`);
  }

  const root = parsed.value;

  if (root.name !== "PathOfBuilding" && root.name !== "PathOfBuilding2") {
    return err(`not a Path of Building file (root <${root.name}>)`);
  }

  const build = childNamed(root, "Build");

  if (!build) {
    return err("missing <Build>");
  }

  const level = Number(build.attrs.level);

  if (!Number.isInteger(level) || level < 1 || level > 100) {
    return err("invalid character level");
  }

  return ok({
    level,
    className: build.attrs.className || undefined,
    ascendancy:
      build.attrs.ascendClassName && build.attrs.ascendClassName !== "None"
        ? build.attrs.ascendClassName
        : undefined,
    stats: readStats(build),
    skills: readSkills(childNamed(root, "Skills")),
    items: readItems(childNamed(root, "Items")),
    passives: readPassives(childNamed(root, "Tree")),
  });
}

/** Os números dos nós da árvore ativa. */
function readPassives(tree: XmlElement | undefined): number[] {
  if (!tree) {
    return [];
  }

  const specs = childrenNamed(tree, "Spec");
  const spec = specs[Number(tree.attrs.activeSpec) - 1] ?? specs[0];
  return (spec?.attrs.nodes ?? "").split(",").map(Number).filter(Boolean);
}

/** Nomes dos `PlayerStat` do PoB para os campos do snapshot. */
const PLAYER_STATS: Record<string, keyof CharacterStats> = {
  Life: "life",
  EnergyShield: "energyShield",
  FireResist: "fireResist",
  ColdResist: "coldResist",
  LightningResist: "lightningResist",
  ChaosResist: "chaosResist",
  FireResistOverCap: "fireResistOverCap",
  ColdResistOverCap: "coldResistOverCap",
  LightningResistOverCap: "lightningResistOverCap",
  ChaosResistOverCap: "chaosResistOverCap",
  Spirit: "spirit",
  SpiritUnreserved: "spiritUnreserved",
  Str: "strength",
  Dex: "dexterity",
  Int: "intelligence",
};

function readStats(build: XmlElement): CharacterStats {
  const stats: CharacterStats = {};

  for (const el of childrenNamed(build, "PlayerStat")) {
    const key = PLAYER_STATS[el.attrs.stat];
    const value = Number(el.attrs.value);

    if (key && Number.isFinite(value)) {
      stats[key] = value;
    }
  }

  return stats;
}

function readSkills(skills: XmlElement | undefined): SnapshotSkill[] {
  if (!skills) {
    return [];
  }

  const sets = childrenNamed(skills, "SkillSet");
  const container = sets.length
    ? (sets.find((set) => set.attrs.id === skills.attrs.activeSkillSet) ??
      sets[0])
    : skills;

  return childrenNamed(container, "Skill").map((skill) => ({
    label: skill.attrs.label || undefined,
    enabled: skill.attrs.enabled !== "false",
    ...(skill.attrs.source ? { fromItem: true } : {}),
    gems: childrenNamed(skill, "Gem")
      .filter((gem) => gem.attrs.gemId)
      .map((gem) => ({
        gemId: gemIdFromMetadataPath(gem.attrs.gemId),
        name: gem.attrs.nameSpec ?? gemIdFromMetadataPath(gem.attrs.gemId),
        level: Number(gem.attrs.level) || 1,
        quality: Number(gem.attrs.quality) || 0,
        isSupport: gem.attrs.gemId.includes("/SupportGem"),
        enabled: gem.attrs.enabled !== "false",
      })),
  }));
}

/** Nomes de slot do PoB. Os demais (frascos, charms, troca de arma) ficam de fora. */
const POB_SLOTS: Record<string, EquipmentSlot> = {
  "Weapon 1": "weapon1",
  "Weapon 2": "weapon2",
  "Helmet": "helmet",
  "Body Armour": "body",
  "Gloves": "gloves",
  "Boots": "boots",
  "Amulet": "amulet",
  "Ring 1": "ring1",
  "Ring 2": "ring2",
  "Belt": "belt",
};

function readItems(items: XmlElement | undefined): SnapshotItem[] {
  if (!items) {
    return [];
  }

  const byId = new Map(
    childrenNamed(items, "Item").map((item) => [item.attrs.id, item.text]),
  );
  const sets = childrenNamed(items, "ItemSet");
  const container = sets.length
    ? (sets.find((set) => set.attrs.id === items.attrs.activeItemSet) ??
      sets[0])
    : items;

  const out: SnapshotItem[] = [];

  for (const slotEl of childrenNamed(container, "Slot")) {
    const slot = POB_SLOTS[slotEl.attrs.name];
    const text = byId.get(slotEl.attrs.itemId);

    if (!slot || slotEl.attrs.itemId === "0" || text === undefined) {
      continue;
    }

    out.push({ slot, ...readItemText(text) });
  }

  return out;
}

/**
 * O texto de item do PoB: `Rarity: X`, nome (raro/único), base e linhas `Chave: valor`.
 * Só extrai o que as regras usam.
 */
export function readItemText(text: string): Omit<SnapshotItem, "slot"> {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const rarityLine = lines.findIndex((line) => line.startsWith("Rarity:"));
  const rarity = rarityLine === -1 ? undefined : readRarity(lines[rarityLine]);

  const header =
    rarityLine === -1 ? [] : lines.slice(rarityLine + 1, rarityLine + 3);
  const named = rarity === "rare" || rarity === "unique";
  const levelReq = lines
    .map((line) => /^(?:LevelReq|Requires Level):?\s*(\d+)/i.exec(line))
    .find(Boolean);
  const number = (key: RegExp) => {
    const match = lines.map((line) => key.exec(line)).find(Boolean);
    return match ? Number(match[1]) : undefined;
  };

  return {
    rarity,
    name: named ? header[0] : undefined,
    baseType: named ? header[1] : header[0],
    requiredLevel: levelReq ? Number(levelReq[1]) : undefined,
    itemLevel: number(/^Item Level:\s*(\d+)/i),
    quality: number(/^Quality:\s*\+?(\d+)/i),
    energyShield: number(/^Energy Shield:\s*(\d+)/i),
    spirit: number(/^Spirit:\s*(\d+)/i),
    ...(lines.includes("Corrupted") ? { corrupted: true } : {}),
    ...readItemMods(lines),
  };
}

const MAX_ITEM_MODS = 16;

/** "+(10-20) to X" rolado em 0,5 vira "+15 to X", com as casas decimais da faixa. */
function resolveRanges(text: string, range: number): string {
  return text.replace(
    /\((-?\d+(?:\.\d+)?)-(-?\d+(?:\.\d+)?)\)/g,
    (_, min: string, max: string) => {
      const decimals = Math.max(
        ...[min, max].map((text) => text.split(".")[1]?.length ?? 0),
      );
      const value = Number(min) + range * (Number(max) - Number(min));
      return String(Number(value.toFixed(decimals)));
    },
  );
}

/**
 * Depois de `Implicits: N` o PoB lista N implícitos e, em seguida, os explícitos. As
 * marcas `{crafted}`, `{tags:...}` saem; `{range:0.5}` diz onde a faixa `(10-20)` rolou.
 */
function readItemMods(lines: string[]): {
  implicits?: string[];
  mods?: string[];
} {
  const index = lines.findIndex((line) => /^Implicits:\s*\d+/i.test(line));

  if (index === -1) {
    return {};
  }

  const count = Number(/(\d+)/.exec(lines[index])![1]);
  const clean = (line: string) => {
    const range = /\{range:([\d.]+)\}/.exec(line)?.[1];
    const text = line.replace(/^(?:\{[^}]*\})+/, "").trim();
    return range === undefined ? text : resolveRanges(text, Number(range));
  };
  const rest = lines
    .slice(index + 1)
    .map(clean)
    .filter(
      (text) => text && !/^(?:Corrupted|Mirrored|Sanctified)$/i.test(text),
    );
  return {
    implicits: rest.slice(0, count),
    mods: rest.slice(count, count + MAX_ITEM_MODS),
  };
}

function readRarity(line: string): SnapshotItem["rarity"] {
  const value = line.slice("Rarity:".length).trim().toLowerCase();
  return value === "normal" ||
    value === "magic" ||
    value === "rare" ||
    value === "unique"
    ? value
    : undefined;
}
