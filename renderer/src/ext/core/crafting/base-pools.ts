import type { ModTierData } from "./mod-tiers";

/**
 * Bases da mesma classe que aceitam exatamente os mesmos mods. Quem procura mods não precisa
 * escolher entre trinta armaduras: basta o tipo (armadura, evasão, escudo de energia...).
 */
export interface BasePool {
  /** Tags que decidem os mods, juntas: identifica o grupo dentro da classe. */
  key: string;
  tags: string[];
  /** Nomes em inglês, em ordem alfabética. */
  bases: string[];
}

export function basePools(data: ModTierData, itemClass: string): BasePool[] {
  const relevant = new Set(data.mods.flatMap((mod) => mod.weightKey));
  const pools = new Map<string, BasePool>();

  for (const [name, base] of Object.entries(data.bases)) {
    if (base.type !== itemClass) {
      continue;
    }

    const tags = base.tags.filter((tag) => relevant.has(tag)).sort();
    const key = tags.join(",");
    const pool = pools.get(key) ?? { key, tags, bases: [] };
    pool.bases.push(name);
    pools.set(key, pool);
  }

  const out = [...pools.values()];

  for (const pool of out) {
    pool.bases.sort((left, right) => left.localeCompare(right));
  }

  // O tipo com mais bases primeiro; os especiais ficam no fim.
  return out.sort(
    (left, right) =>
      right.bases.length - left.bases.length ||
      left.key.localeCompare(right.key),
  );
}

export type DefenceKind = "armour" | "evasion" | "energyShield";
const DEFENCE_TAGS: Record<string, DefenceKind[]> = {
  str_armour: ["armour"],
  dex_armour: ["evasion"],
  int_armour: ["energyShield"],
  str_dex_armour: ["armour", "evasion"],
  str_int_armour: ["armour", "energyShield"],
  dex_int_armour: ["evasion", "energyShield"],
  str_dex_int_armour: ["armour", "evasion", "energyShield"],
};

/** O tipo de defesa que as tags dizem, para dar nome ao grupo. */
export function poolDefences(pool: BasePool): DefenceKind[] | undefined {
  const tag = pool.tags.find((t) => t in DEFENCE_TAGS);
  return tag ? DEFENCE_TAGS[tag] : undefined;
}

export const SPELL_ELEMENTS = [
  "fire",
  "cold",
  "lightning",
  "chaos",
  "physical",
] as const;
export type SpellElement = (typeof SPELL_ELEMENTS)[number];

/** Varinhas e cajados de um elemento só não aceitam magia dos outros quatro. */
export function poolElement(pool: BasePool): SpellElement | undefined {
  const blocked = SPELL_ELEMENTS.filter((entry) =>
    pool.tags.includes(`no_${entry}_spell_mods`),
  );
  return blocked.length === SPELL_ELEMENTS.length - 1
    ? SPELL_ELEMENTS.find((entry) => !blocked.includes(entry))
    : undefined;
}

/** Assunto do mod, para achar o que se procura sem ler a lista toda. */
export const MOD_THEMES = [
  "minions",
  "resistances",
  "attributes",
  "defences",
  "life",
  "damage",
  "other",
] as const;
export type ModTheme = (typeof MOD_THEMES)[number];

/** Vale o primeiro que casar: dano de lacaio é de lacaio, não de dano. */
const THEME_RULES: ReadonlyArray<[ModTheme, RegExp]> = [
  ["minions", /\b(?:Minions?|Allies|Companions?)\b/i],
  ["other", /\bMovement Speed\b/i],
  ["resistances", /\bResistances?\b(?! .*Enem)/i],
  [
    "attributes",
    /\bto (?:Strength|Dexterity|Intelligence|all Attributes)\b|Attribute Requirements/i,
  ],
  ["damage", /\b(?:Leeche?s?|Leeched)\b/i],
  ["defences", /\b(?:Armour|Evasion|Energy Shield|Block|Deflect\w*|Stun)\b/i],
  ["life", /\b(?:Life|Mana|Spirit|Recoup\w*|Flask|Charm)s?\b/i],
  [
    "damage",
    /\b(?:Damage|Critical|Speed|Accuracy|Magnitude|Penetrates?|Projectiles?|Skills?|Ailments?|Ignite|Freeze|Shock|Chill|Poison|Bleeding)\b/i,
  ],
];

export function modTheme(text: string): ModTheme {
  return THEME_RULES.find(([, rule]) => rule.test(text))?.[0] ?? "other";
}
