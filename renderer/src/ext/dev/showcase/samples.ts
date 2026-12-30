/** Itens de exemplo da vitrine (cópia avançada, Ctrl+Alt+C). */

export const WAYSTONE = `Item Class: Waystones
Rarity: Rare
Blasted Control
Waystone (Tier 16)
--------
Monster Level: 80
Revives Available: 0 (augmented)
Pack Size: +20% (augmented)
Magic Monsters: +30% (augmented)
Rare Monsters: +71% (augmented)
Waystone Drop Chance: +90% (augmented)
Item Rarity: +17% (augmented)
Monster Effectiveness: +45% (augmented)
--------
Item Level: 79
--------
{ Prefix Modifier "Painful" (Tier: 1) }
30(26-30)% increased Monster Damage
{ Prefix Modifier "Enduring" (Tier: 1) }
Monsters are Armoured
{ Prefix Modifier "Slowing" (Tier: 1) }
Players are periodically Cursed with Temporal Chains \u2014 Unscalable Value
{ Suffix Modifier "of the Unwavering" (Tier: 1) }
Monsters have 71(70-79)% increased Ailment Threshold
Monsters have 72(70-79)% increased Stun Threshold
{ Suffix Modifier "of Drought" (Tier: 1) }
Players gain 33(35-30)% reduced Flask Charges
{ Suffix Modifier "of Shattering" (Tier: 1) }
Monsters Break Armour equal to 36(30-45)% of Physical Damage dealt
--------
Can be used in a Map Device, allowing you to enter a Map. Waystones can only be used once.
--------
Corrupted
`;

export const RARE_BOOTS = `Item Class: Boots
Rarity: Rare
Gale Stride
Bound Sandals
--------
Evasion Rating: 180
--------
Requirements:
Level: 65
Dex: 96
--------
Item Level: 79
--------
{ Prefix Modifier "Hellion's" (Tier: 1) — Speed }
30% increased Movement Speed
{ Prefix Modifier "Virile" (Tier: 1) — Life }
+120(110-130) to maximum Life
{ Suffix Modifier "of the Kaleidoscope" (Tier: 2) — Elemental, Resistance }
+35(31-35)% to all Elemental Resistances
{ Suffix Modifier "of Tzteosh" (Tier: 3) — Elemental, Fire, Resistance }
+34(31-35)% to Fire Resistance
`;

/** Único com preço no poe.ninja (cópia simples, Ctrl+C). */
export const UNIQUE_AMULET = `Item Class: Amulets
Rarity: Unique
Astramentis
Stellar Amulet
--------
Requirements:
Level: 64
--------
Item Level: 81
--------
+6 to all Attributes (implicit)
--------
+94 to all Attributes
`;

/** Liga usada nas cenas de price check (nome real, lido do poe.ninja na captura). */
export const SHOWCASE_LEAGUE = "Conquerors of Wraeclast";

/** Quase perfeito (inspirado num print de stream): tudo bom… e um mod inútil. */
export const ALMOST_PERFECT_BOOTS = `Item Class: Boots
Rarity: Rare
Blight Pace
Bladed Shoes
--------
Evasion Rating: 145
Energy Shield: 44
--------
Requirements:
Level: 61
Dex: 29
Int: 29
--------
Item Level: 80
--------
{ Prefix Modifier "Hellion's" (Tier: 1) — Speed }
30% increased Movement Speed
{ Prefix Modifier "Mirage's" (Tier: 1) — Defences }
26(24-28)% increased Evasion and Energy Shield
{ Prefix Modifier "Thaumaturgist's" (Tier: 2) — Mana }
+67(65-79) to maximum Mana
{ Suffix Modifier "of the Worthy" (Tier: 1) }
35% reduced Attribute Requirements
{ Suffix Modifier "of Haast" (Tier: 1) — Elemental, Cold, Resistance }
+38(36-40)% to Cold Resistance
{ Suffix Modifier "of Ephij" (Tier: 1) — Elemental, Lightning, Resistance }
+40(36-40)% to Lightning Resistance
`;

/** Raro de quem está upando (nível 52): uns mods no teto do nível, outros não. */
export const LEVELING_ROBE = `Item Class: Body Armours
Rarity: Rare
Grim Shell
Silk Robe
--------
Energy Shield: 61
--------
Requirements:
Level: 44
Int: 59
--------
Item Level: 52
--------
{ Prefix Modifier "Sanguine" (Tier: 8) — Life }
+81(80-99) to maximum Life
{ Prefix Modifier "Seraphim's" (Tier: 5) — Defences, Energy Shield }
65(56-67)% increased Energy Shield
{ Suffix Modifier "of the Furnace" (Tier: 4) — Elemental, Fire, Resistance }
+29(26-30)% to Fire Resistance
{ Suffix Modifier "of the Seal" (Tier: 6) — Elemental, Cold, Resistance }
+17(16-20)% to Cold Resistance
{ Suffix Modifier "of the Prodigy" (Tier: 4) — Attribute }
+24(21-24) to Intelligence
`;

/** Gema de habilidade: o price check mostra o tier, as tags e o atalho para o guia de gemas. */
export const SKILL_GEM = `Item Class: Skill Gems
Rarity: Gem
Fireball
--------
Spell, Projectile, AoE, Fire
Level: 12
Cost: 34 Mana
Cast Time: 1.20 sec
Critical Hit Chance: 7.00%
--------
Requires: Level 52, 75 Int
--------
Launch a large ball of Fire which explodes on impact. The explosion Consumes a Fire Infusion if possible to launch a ring of smaller firebolts.
--------
Place into an empty Skill Socket in the Skills Panel to gain the Skill. Right click to remove from the Skills Panel.`;

/** Cetro com encaixe vazio, para o simulador de runas. */
export const SOCKET_SCEPTRE = `Item Class: Sceptres
Rarity: Rare
Rapture Crusher
Rattling Sceptre
--------
Spirit: 100
--------
Requires: Level 20
--------
Sockets: S S 
--------
Item Level: 27
--------
+44 to maximum Mana
+1 to Level of all Minion Skills
+14 to Intelligence`;

/** O mesmo cetro em quatro momentos do craft, para o "Antes e depois". */
const craftStep = (rarity: string, name: string, mods: string[]) =>
  `Item Class: Sceptres
Rarity: ${rarity}
${name}
--------
Spirit: 100
--------
Requires: Level 20
--------
Item Level: 60
--------
${mods.join("\n")}`;
const RARE_NAME = "Rapture Crusher\nRattling Sceptre";
const MANA = `{ Prefix Modifier "Azure" (Tier: 8) — Mana }
+44(40-54) to maximum Mana`;
const INT = (value: number) => `{ Suffix Modifier "of the Pupil" (Tier: 6) }
+${value}(13-20) to Intelligence`;
const LEVEL = (
  value: number,
) => `{ Suffix Modifier "of Command" (Tier: 4) — Minion }
+${value}(1-2) to Level of all Minion Skills`;
const LIFE = (
  value: number,
) => `{ Prefix Modifier "Vital" (Tier: 5) — Life, Minion }
Minions have ${value}(21-25)% increased maximum Life`;
export const CRAFT_STEPS = [
  craftStep("Rare", RARE_NAME, [MANA, INT(14)]),
  craftStep("Rare", RARE_NAME, [MANA, INT(14), LEVEL(1)]),
  craftStep("Rare", RARE_NAME, [INT(14), LEVEL(1), LIFE(25)]),
  craftStep("Rare", RARE_NAME, [INT(18), LEVEL(2), LIFE(21)]),
];

/** Cetro com mods de aliados: fora do guia, mas ajudam uma build de lacaios. */
export const ALLY_SCEPTRE = `Item Class: Sceptres
Rarity: Rare
Rapture Crusher
Rattling Sceptre
--------
Spirit: 100
--------
Requires: Level 20
--------
Item Level: 27
--------
{ Prefix Modifier "Azure" (Tier: 10) — Mana }
+20(15-24) to maximum Mana
{ Prefix Modifier "Humming" (Tier: 9) — Damage, Elemental, Lightning, Attack }
Allies in your Presence deal 1 to 6(4-6) added Attack Lightning Damage
{ Suffix Modifier "of Anger" (Tier: 5) — Damage, Critical }
Allies in your Presence have 18(15-19)% increased Critical Damage Bonus
{ Suffix Modifier "of the Newt" (Tier: 8) — Life }
Allies in your Presence Regenerate 3.5(3.1-4) Life per second
{ Suffix Modifier "of the Crystal" (Tier: 5) — Elemental, Fire, Cold, Lightning, Resistance }
Allies in your Presence have +6(3-6)% to all Elemental Resistances
{ Suffix Modifier "of Command" (Tier: 4) — Minion, Gem }
+1 to Level of all Minion Skills`;

/** Bota fraca com um mod fraturado mediano: não pode sair como "Promissor". */
export const WEAK_FRACTURED_BOOTS = `Item Class: Boots
Rarity: Rare
Empyrean Urge
Braced Sabatons
--------
Requires: Level 33
--------
Item Level: 38
--------
{ Prefix Modifier "Armoured" (Tier: 6) — Defences }
40(33-41)% increased Armour and Evasion
{ Prefix Modifier "Healthy" (Tier: 7) — Life }
+35(30-39) to maximum Life
{ Fractured Prefix Modifier "Gazelle's" (Tier: 4) — Speed }
20% increased Movement Speed (fractured)
{ Suffix Modifier "of the Salamander" (Tier: 7) — Elemental, Fire, Resistance }
+14(11-15)% to Fire Resistance
{ Suffix Modifier "of the Seal" (Tier: 8) — Elemental, Cold, Resistance }
+10(6-10)% to Cold Resistance
{ Suffix Modifier "of the Lizard" (Tier: 5) — Life }
6(5.1-6) Life Regeneration per second
--------
Fractured Item`;

/** Anel com vida e resistências, para comparar com os dois que o personagem usa. */
export const RING = `Item Class: Rings
Rarity: Rare
Dusk Loop
Sapphire Ring
--------
Requires: Level 40
--------
Item Level: 45
--------
{ Implicit Modifier — Elemental, Cold, Resistance }
+26(20-30)% to Cold Resistance (implicit)
--------
{ Prefix Modifier "Healthy" (Tier: 6) — Life }
+58(50-59) to maximum Life
{ Suffix Modifier "of the Salamander" (Tier: 5) — Elemental, Fire, Resistance }
+24(21-25)% to Fire Resistance
{ Suffix Modifier "of the Thunderhead" (Tier: 5) — Elemental, Lightning, Resistance }
+23(21-25)% to Lightning Resistance`;
