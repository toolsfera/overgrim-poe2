// @ts-check
/**
 * O que é escolha nossa no caminho de cada tipo: as habilidades por faixa de nível. São as que mais aparecem
 * para aquele jeito de jogar; nenhum guia foi copiado. O resto (ordem dos suportes, notáveis) é medido
 * ou tirado dos dados por build-paths.mjs.
 */

/**
 * As faixas. `level` é onde se mede; `supports`, quantos encaixes é comum ter ali; `supportTier`, até que classe
 * de gema de suporte dá para esperar. O jogo não publica um nível para os suportes: é uma estimativa.
 */
export const STAGES = [
  { from: 1, level: 8, supports: 1, supportTier: 1 },
  { from: 14, level: 22, supports: 2, supportTier: 1 },
  { from: 31, level: 40, supports: 2, supportTier: 2 },
  { from: 52, level: 58, supports: 3, supportTier: 3 },
  { from: 65, level: 72, supports: 4, supportTier: 4 },
  { from: 82, level: 90, supports: 5, supportTier: 5 },
];

/**
 * Famílias que a conta do PoB põe no alto, mas que atrapalham quem está começando ou dependem do que
 * a pessoa não tem.
 */
export const SKIP_SUPPORTS = new Set([
  // Gasta a própria vida a cada uso.
  "Extraction",
  // Só funciona depois de andar uma distância.
  "Hit and Run",
  // Põe recarga longa na habilidade principal.
  "Grants Cooldown",
  // Tira o choque, o congelamento e a queimadura.
  "Elemental Focus",
]);

const why = (/** @type {string} */ name, /** @type {string} */ reason) => ({
  name,
  why: reason,
});

export const PATHS = [
  {
    id: "minions",
    element: "Fire",
    passives: { want: /\b[Mm]inions?\b/, not: /Companion|Totem|Offering/ },
    ascendancies: [
      ["Infernalist", "Loyal Hellhound"],
      ["Disciple of Varashta", "Barya of Ruzhan"],
    ],
    className: "Witch",
    classId: 1,
    weapon: "Sceptre",
    offhand: "Focus",
    stages: [
      { main: "Skeletal Sniper", extra: [why("Unearth", "damage")] },
      {
        main: "Skeletal Arsonist",
        extra: [
          why("Skeletal Sniper", "damage"),
          why("Pain Offering", "boost"),
          why("Raging Spirits", "damage"),
        ],
      },
      {
        main: "Skeletal Arsonist",
        extra: [
          why("Skeletal Frost Mage", "control"),
          why("Pain Offering", "boost"),
          why("Skeletal Reaver", "damage"),
        ],
      },
      {
        main: "Skeletal Arsonist",
        extra: [
          why("Skeletal Cleric", "defence"),
          why("Pain Offering", "boost"),
          why("Skeletal Frost Mage", "control"),
        ],
      },
      {
        main: "Skeletal Arsonist",
        extra: [
          why("Skeletal Cleric", "defence"),
          why("Pain Offering", "boost"),
          why("Skeletal Frost Mage", "control"),
          why("Elemental Weakness", "curse"),
        ],
      },
      {
        main: "Skeletal Arsonist",
        extra: [
          why("Skeletal Cleric", "defence"),
          why("Pain Offering", "boost"),
          why("Skeletal Frost Mage", "control"),
          why("Elemental Weakness", "curse"),
        ],
      },
    ],
  },
  {
    id: "lightning",
    element: "Lightning",
    passives: {
      want: /Lightning Damage|Shock|Electrocut/,
      not: /Attack|Weapon|Minion|Bow|Spear|Quarterstaff/,
    },
    ascendancies: [
      ["Stormweaver", "Shaper of Storms"],
      ["Invoker", "I am the Thunder..."],
    ],
    className: "Sorceress",
    classId: 7,
    weapon: "Wand",
    offhand: "Focus",
    stages: [
      { main: "Spark", extra: [why("Frost Bomb", "expose")] },
      {
        main: "Spark",
        extra: [why("Orb of Storms", "damage"), why("Frost Bomb", "expose")],
      },
      {
        main: "Spark",
        extra: [
          why("Orb of Storms", "damage"),
          why("Mana Tempest", "boost"),
          why("Elemental Weakness", "curse"),
        ],
      },
      {
        main: "Spark",
        extra: [
          why("Lightning Conduit", "damage"),
          why("Mana Tempest", "boost"),
          why("Elemental Weakness", "curse"),
        ],
      },
      {
        main: "Spark",
        extra: [
          why("Lightning Conduit", "damage"),
          why("Mana Tempest", "boost"),
          why("Elemental Weakness", "curse"),
        ],
      },
      {
        main: "Spark",
        extra: [
          why("Lightning Conduit", "damage"),
          why("Mana Tempest", "boost"),
          why("Elemental Weakness", "curse"),
        ],
      },
    ],
  },
  {
    id: "fire",
    element: "Fire",
    passives: {
      want: /Fire Damage|Ignite|Flammab/,
      not: /Attack|Weapon|Minion|Bow|Spear|Quarterstaff|Mace/,
    },
    ascendancies: [
      ["Infernalist", "Pyromantic Pact"],
      ["Smith of Kitava", "Heat of the Forge"],
    ],
    className: "Sorceress",
    classId: 7,
    weapon: "Staff",
    stages: [
      { main: "Flame Wall", extra: [why("Volcano", "damage")] },
      {
        main: "Fireball",
        extra: [why("Flame Wall", "boost"), why("Living Bomb", "damage")],
      },
      {
        main: "Fireball",
        extra: [
          why("Flame Wall", "boost"),
          why("Living Bomb", "damage"),
          why("Elemental Weakness", "curse"),
        ],
      },
      {
        main: "Fireball",
        extra: [
          why("Firestorm", "damage"),
          why("Flame Wall", "boost"),
          why("Elemental Weakness", "curse"),
        ],
      },
      {
        main: "Fireball",
        extra: [
          why("Firestorm", "damage"),
          why("Flame Wall", "boost"),
          why("Elemental Weakness", "curse"),
        ],
      },
      {
        main: "Fireball",
        extra: [
          why("Firestorm", "damage"),
          why("Flame Wall", "boost"),
          why("Elemental Weakness", "curse"),
        ],
      },
    ],
  },
  {
    id: "cold",
    element: "Cold",
    passives: {
      want: /Cold Damage|Freeze|Chill/,
      not: /Attack|Weapon|Minion|Bow|Spear|Quarterstaff/,
    },
    ascendancies: [
      ["Stormweaver", "Heavy Snows"],
      ["Invoker", "I am the Blizzard..."],
    ],
    className: "Sorceress",
    classId: 7,
    weapon: "Wand",
    offhand: "Focus",
    stages: [
      { main: "Ice Nova", extra: [why("Frost Bomb", "expose")] },
      {
        main: "Ice Nova",
        extra: [why("Frostbolt", "combo"), why("Frost Bomb", "expose")],
      },
      {
        main: "Ice Nova",
        extra: [
          why("Frostbolt", "combo"),
          why("Frost Bomb", "expose"),
          why("Elemental Weakness", "curse"),
        ],
      },
      {
        main: "Comet",
        extra: [
          why("Ice Nova", "control"),
          why("Frost Bomb", "expose"),
          why("Elemental Weakness", "curse"),
        ],
      },
      {
        main: "Comet",
        extra: [
          why("Ice Nova", "control"),
          why("Eye of Winter", "damage"),
          why("Elemental Weakness", "curse"),
        ],
      },
      {
        main: "Comet",
        extra: [
          why("Ice Nova", "control"),
          why("Eye of Winter", "damage"),
          why("Elemental Weakness", "curse"),
        ],
      },
    ],
  },
  {
    id: "chaos",
    element: "Chaos",
    passives: {
      want: /Chaos Damage|Wither|Damage over Time/,
      not: /Attack|Weapon|Minion|Bow|Poison|Bleed|taken|Resistance|Physical|Herald/,
    },
    ascendancies: [
      ["Lich", "Rupture the Soul"],
      ["Acolyte of Chayula", "Sap of Nightmares"],
    ],
    className: "Witch",
    classId: 1,
    weapon: "Wand",
    offhand: "Focus",
    stages: [
      { main: "Contagion", extra: [] },
      {
        main: "Essence Drain",
        extra: [why("Contagion", "combo"), why("Withering Presence", "boost")],
      },
      {
        main: "Essence Drain",
        extra: [
          why("Contagion", "combo"),
          why("Withering Presence", "boost"),
          why("Despair", "curse"),
        ],
      },
      {
        main: "Essence Drain",
        extra: [
          why("Contagion", "combo"),
          why("Withering Presence", "boost"),
          why("Despair", "curse"),
        ],
      },
      {
        main: "Essence Drain",
        extra: [
          why("Contagion", "combo"),
          why("Withering Presence", "boost"),
          why("Despair", "curse"),
        ],
      },
      {
        main: "Essence Drain",
        extra: [
          why("Contagion", "combo"),
          why("Withering Presence", "boost"),
          why("Despair", "curse"),
        ],
      },
    ],
  },
  {
    id: "bow",
    element: "Lightning",
    passives: {
      want: /\bBows?\b|Projectile/,
      not: /Crossbow|Spear|Spell|Grenade|Minion/,
    },
    ascendancies: [
      ["Deadeye", "Endless Munitions"],
      ["Spirit Walker", "Sacred Unity"],
    ],
    className: "Ranger",
    classId: 2,
    weapon: "Bow",
    stages: [
      { main: "Lightning Arrow", extra: [why("Poisonburst Arrow", "damage")] },
      {
        main: "Lightning Arrow",
        extra: [
          why("Electrocuting Arrow", "control"),
          why("Herald of Thunder", "boost"),
        ],
      },
      {
        main: "Lightning Arrow",
        extra: [
          why("Electrocuting Arrow", "control"),
          why("Snipe", "boss"),
          why("Herald of Thunder", "boost"),
        ],
      },
      {
        main: "Lightning Arrow",
        extra: [
          why("Magnetic Salvo", "boss"),
          why("Electrocuting Arrow", "control"),
          why("Herald of Thunder", "boost"),
        ],
      },
      {
        main: "Lightning Arrow",
        extra: [
          why("Magnetic Salvo", "boss"),
          why("Electrocuting Arrow", "control"),
          why("Herald of Thunder", "boost"),
        ],
      },
      {
        main: "Lightning Arrow",
        extra: [
          why("Magnetic Salvo", "boss"),
          why("Electrocuting Arrow", "control"),
          why("Herald of Thunder", "boost"),
        ],
      },
    ],
  },
  {
    id: "melee",
    element: null,
    passives: {
      want: /Melee|Maces?\b|Slam|Heavy Stun|Physical Damage/,
      not: /Spear|Quarterstaff|Sword|Minion|Bow|Dagger|Spell|taken|Bleed/,
    },
    ascendancies: [
      ["Titan", "Crushing Impacts"],
      ["Warbringer", "Warcaller's Bellow"],
    ],
    className: "Warrior",
    classId: 6,
    weapon: "Two Hand Mace",
    stages: [
      { main: "Boneshatter", extra: [why("Rolling Slam", "control")] },
      {
        main: "Boneshatter",
        extra: [why("Armour Breaker", "boost"), why("Perfect Strike", "boss")],
      },
      {
        main: "Boneshatter",
        extra: [
          why("Leap Slam", "movement"),
          why("Sunder", "damage"),
          why("Armour Breaker", "boost"),
        ],
      },
      {
        main: "Boneshatter",
        extra: [
          why("Leap Slam", "movement"),
          why("Hammer of the Gods", "boss"),
          why("Armour Breaker", "boost"),
        ],
      },
      {
        main: "Boneshatter",
        extra: [
          why("Leap Slam", "movement"),
          why("Hammer of the Gods", "boss"),
          why("Armour Breaker", "boost"),
        ],
      },
      {
        main: "Boneshatter",
        extra: [
          why("Leap Slam", "movement"),
          why("Hammer of the Gods", "boss"),
          why("Armour Breaker", "boost"),
        ],
      },
    ],
  },
  {
    id: "crit",
    element: "Cold",
    passives: {
      want: /Critical/,
      not: /Minion|Spear|Bow|Dagger|Sword|taken|against you/,
    },
    ascendancies: [
      ["Invoker", "Sunder my Enemies..."],
      ["Amazon", "Critical Strike"],
    ],
    className: "Monk",
    classId: 10,
    weapon: "Quarterstaff",
    stages: [
      { main: "Glacial Cascade", extra: [why("Killing Palm", "boost")] },
      {
        main: "Ice Strike",
        extra: [why("Tempest Bell", "boss"), why("Killing Palm", "boost")],
      },
      {
        main: "Ice Strike",
        extra: [
          why("Tempest Bell", "boss"),
          why("Herald of Ice", "boost"),
          why("Killing Palm", "boost"),
        ],
      },
      {
        main: "Ice Strike",
        extra: [
          why("Tempest Bell", "boss"),
          why("Herald of Ice", "boost"),
          why("Shattering Palm", "control"),
        ],
      },
      {
        main: "Ice Strike",
        extra: [
          why("Tempest Bell", "boss"),
          why("Herald of Ice", "boost"),
          why("Shattering Palm", "control"),
        ],
      },
      {
        main: "Ice Strike",
        extra: [
          why("Tempest Bell", "boss"),
          why("Herald of Ice", "boost"),
          why("Shattering Palm", "control"),
        ],
      },
    ],
  },
];
