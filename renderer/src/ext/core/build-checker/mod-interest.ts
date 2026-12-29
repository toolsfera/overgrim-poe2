import { LOSS, type BuildForFit } from "./build-fit";

/**
 * Mods que o guia não pede e que não cobrem um buraco da build, mas ajudam mesmo assim.
 * Cada um tem um motivo que a tela explica; na dúvida, o mod fica como "sem uso".
 */
export type ModInterest =
  /** "Allies in your Presence" e "Minions": os lacaios do personagem ganham. */
  | { kind: "minions" }
  /** Fortalece um tipo de dano ou velocidade de uma habilidade ligada na build. */
  | { kind: "skills"; gems: string[] }
  | { kind: "mana" | "defence" | "resist" | "attribute" | "movement" | "loot" };

const MINION_TARGET = /^(?:Allies in your Presence|Minions)\b/;
const OTHER_TARGET =
  /^(?:Allies|Minions|Enemies|Companions?|Totems|Monsters?)\b/;
const MOVEMENT = /increased Movement Speed$/;
const LOOT = /increased Rarity of Items found$/;
const RESIST = /to (?:all Elemental|(?:\w+ and )?\w+) Resistances?$/;
const ATTRIBUTE =
  /to (?:all Attributes|(?:Strength|Dexterity|Intelligence)(?: and \w+)?)$/;
const MANA = /(?:to|increased) maximum Mana$|Mana Regeneration Rate$/;
const DEFENCE =
  /maximum (?:Life|Energy Shield)$|Life Regeneration (?:per second|rate)$|Stun Threshold$|(?:Armour|Evasion Rating|Energy Shield)$/;

/** Tipos de dano e de uso: a palavra no mod é a mesma tag da gema. */
const SKILL_TAGS = [
  "Fire",
  "Cold",
  "Lightning",
  "Chaos",
  "Physical",
  "Spell",
  "Projectile",
  "Area",
] as const;

/** Tags que a habilidade precisa ter para o mod valer; vazio = não é mod de dano. */
function wantedTags(ref: string): string[] {
  if (/increased Cast Speed$/.test(ref)) {
    return ["Spell"];
  }

  if (/increased Attack Speed$/.test(ref)) {
    return ["Attack"];
  }

  if (/Attack and Cast Speed$/.test(ref)) {
    return ["Attack|Spell"];
  }

  if (!/\bDamage\b/.test(ref) || /\b(?:taken|Reflect)/i.test(ref)) {
    return [];
  }

  const tags: string[] = SKILL_TAGS.filter((tag) =>
    new RegExp(`\\b${tag}\\b`).test(ref),
  );

  if (/\bAttacks?\b/.test(ref)) {
    tags.push("Attack");
  }

  return tags;
}

export function modInterest(
  label: string,
  ref: string,
  build: BuildForFit,
): ModInterest | undefined {
  if (LOSS.test(label)) {
    return undefined;
  }

  const gems = [...build.gemTags];

  if (MINION_TARGET.test(ref)) {
    return gems.some(([, tags]) => tags.includes("Minion"))
      ? { kind: "minions" }
      : undefined;
  }

  if (OTHER_TARGET.test(ref)) {
    return undefined;
  }

  const wanted = wantedTags(ref);

  if (wanted.length) {
    // O dano do lacaio é dele: o mod do personagem não passa para ele.
    const helped = gems.filter(
      ([, tags]) =>
        !tags.includes("Minion") &&
        wanted.every((want) => want.split("|").some((t) => tags.includes(t))),
    );
    return helped.length
      ? { kind: "skills", gems: helped.map(([name]) => name) }
      : undefined;
  }

  if (MOVEMENT.test(ref)) {
    return { kind: "movement" };
  }

  if (LOOT.test(ref)) {
    return { kind: "loot" };
  }

  if (RESIST.test(ref)) {
    return { kind: "resist" };
  }

  if (ATTRIBUTE.test(ref)) {
    return { kind: "attribute" };
  }

  if (MANA.test(ref)) {
    return { kind: "mana" };
  }

  if (DEFENCE.test(ref)) {
    return { kind: "defence" };
  }

  return undefined;
}
