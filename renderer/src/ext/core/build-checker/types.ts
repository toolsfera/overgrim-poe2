/**
 * O personagem como o build checker o vê, independente da origem (PoB hoje;
 * poe.ninja ou a conta oficial depois). As regras e o diff só conhecem este tipo.
 */
export interface CharacterSnapshot {
  level: number;
  className?: string;
  ascendancy?: string;
  /** Valores finais já calculados pela origem (o PoB salva os dele no XML). */
  stats: CharacterStats;
  skills: SnapshotSkill[];
  items: SnapshotItem[];
  /** Os nós da árvore, pelo número do jogo; vazio quando a origem não os traz. */
  passives?: number[];
}

export interface CharacterStats {
  life?: number;
  energyShield?: number;
  /** Resistências finais, já com o cap e as penalidades aplicadas. */
  fireResist?: number;
  coldResist?: number;
  lightningResist?: number;
  chaosResist?: number;
  /** Quanto cada resistência passa do limite (o PoB informa). */
  fireResistOverCap?: number;
  coldResistOverCap?: number;
  lightningResistOverCap?: number;
  chaosResistOverCap?: number;
  spirit?: number;
  spiritUnreserved?: number;
  /** Atributos finais, para saber que bases o personagem já consegue vestir. */
  strength?: number;
  dexterity?: number;
  intelligence?: number;
}

export interface SnapshotSkill {
  label?: string;
  enabled: boolean;
  /** Habilidade concedida nativamente por um item equipado (não ocupa slot de gema). */
  fromItem?: boolean;
  gems: SnapshotGem[];
}

export interface SnapshotGem {
  /** Último trecho do caminho de metadados, ex.: `SkillGemVolcano`. Igual ao do `.build.json`. */
  gemId: string;
  name: string;
  level: number;
  quality: number;
  isSupport: boolean;
  enabled: boolean;
}

/** Slots de equipamento que o build checker avalia. */
export type EquipmentSlot =
  | "weapon1"
  | "weapon2"
  | "helmet"
  | "body"
  | "gloves"
  | "boots"
  | "amulet"
  | "ring1"
  | "ring2"
  | "belt";

export const EQUIPMENT_SLOTS: readonly EquipmentSlot[] = [
  "weapon1",
  "weapon2",
  "helmet",
  "body",
  "gloves",
  "boots",
  "amulet",
  "ring1",
  "ring2",
  "belt",
];

export interface SnapshotItem {
  slot: EquipmentSlot;
  rarity?: "normal" | "magic" | "rare" | "unique";
  name?: string;
  baseType?: string;
  requiredLevel?: number;
  itemLevel?: number;
  quality?: number;
  corrupted?: boolean;
  /** Escudo de energia e espírito da própria peça, já com os mods dela. */
  energyShield?: number;
  spirit?: number;
  /** Mods em inglês, no texto do PoB, com o valor rolado. */
  implicits?: string[];
  mods?: string[];
}
