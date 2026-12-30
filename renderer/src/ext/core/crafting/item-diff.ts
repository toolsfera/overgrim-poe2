/**
 * Compara dois retratos do mesmo item (antes e depois de uma moeda). Os mods são casados
 * pelo stat, e não pelo texto, porque o texto muda com o valor.
 */
export type SnapshotRarity = "normal" | "magic" | "rare" | "unique" | "other";

/** Números do item que mudam junto com os mods. */
export const SNAPSHOT_PROPS = [
  "armour",
  "evasion",
  "energyShield",
  "dps",
  "spirit",
  "quality",
  "sockets",
] as const;
export type SnapshotProp = (typeof SNAPSHOT_PROPS)[number];

export interface SnapshotStat {
  /** Ref em inglês do stat; junto com o tipo, identifica a linha. */
  ref: string;
  type: "implicit" | "explicit" | "fractured" | "desecrated" | "enchant";
  label: string;
  value?: number;
}

export interface ItemSnapshot {
  at: number;
  name: string;
  base: string;
  category: string;
  itemLevel?: number;
  rarity: SnapshotRarity;
  corrupted: boolean;
  stats: SnapshotStat[];
  props: Partial<Record<SnapshotProp, number>>;
}

export type StatChange =
  | { kind: "added"; after: SnapshotStat }
  | { kind: "removed"; before: SnapshotStat }
  | {
      kind: "changed";
      before: SnapshotStat;
      after: SnapshotStat;
      delta?: number;
    }
  | { kind: "kept"; after: SnapshotStat };

export type CraftAction =
  | "transmute"
  | "augment"
  | "regal"
  | "alchemy"
  | "exalted"
  | "annul"
  | "chaos"
  | "divine"
  | "fracture"
  | "desecrate"
  | "quality"
  | "socket"
  | "vaal";

export interface ItemDiff {
  stats: StatChange[];
  props: Array<{ prop: SnapshotProp; before: number; after: number }>;
  rarity?: { before: SnapshotRarity; after: SnapshotRarity };
  corrupted: boolean;
  /** Moeda que explica a mudança; sem uma explicação só, fica vazio. */
  action?: CraftAction;
}

/** Só estes lados mudam com moeda; implícito muda ao corromper. */
const ROLLED = new Set<SnapshotStat["type"]>([
  "explicit",
  "fractured",
  "desecrated",
]);

/** Fraturar ou revelar muda o tipo da linha, não o mod: os três casam entre si. */
function keyOf(stat: SnapshotStat): string {
  return `${ROLLED.has(stat.type) ? "rolled" : stat.type}|${stat.ref}`;
}

/** Dois mods do mesmo stat (um deles híbrido) contam juntos, como na tela do item. */
function merged(stats: readonly SnapshotStat[]): Map<string, SnapshotStat> {
  const out = new Map<string, SnapshotStat>();

  for (const stat of stats) {
    const key = keyOf(stat);
    const same = out.get(key);

    if (!same) {
      out.set(key, stat);
    } else if (same.value !== undefined && stat.value !== undefined) {
      out.set(key, {
        ...same,
        value: same.value + stat.value,
        label: `${same.label} + ${stat.label}`,
      });
    }
  }

  return out;
}

const RANK: Record<SnapshotRarity, number> = {
  normal: 0,
  magic: 1,
  rare: 2,
  unique: 3,
  other: 4,
};

/** Parte dos stats rolados que os dois têm em comum, de 0 a 1. */
function overlap(first: ItemSnapshot, second: ItemSnapshot): number {
  const rolled = (snapshot: ItemSnapshot) =>
    new Set(snapshot.stats.filter((stat) => ROLLED.has(stat.type)).map(keyOf));
  const left = rolled(first);
  const right = rolled(second);
  const smaller = Math.min(left.size, right.size);

  if (!smaller) {
    return 1;
  }

  return [...left].filter((key) => right.has(key)).length / smaller;
}

/**
 * O retrato novo é a mesma peça do antigo? Base, nível e classe não mudam com moeda, a
 * raridade não volta e corromper não tem volta. Dois raros precisam ter o mesmo nome; antes
 * disso (o nome de um mágico muda com os mods), metade dos mods em comum.
 */
export function isSameItem(before: ItemSnapshot, after: ItemSnapshot): boolean {
  if (
    before.base !== after.base ||
    before.category !== after.category ||
    before.itemLevel !== after.itemLevel ||
    RANK[after.rarity] < RANK[before.rarity] ||
    (before.corrupted && !after.corrupted)
  ) {
    return false;
  }

  if (before.rarity === "rare" && after.rarity === "rare") {
    return before.name === after.name;
  }

  return overlap(before, after) >= 0.5;
}

/** Nada mudou: copiar o mesmo item duas vezes não vira um passo. */
export function isSameState(left: ItemSnapshot, right: ItemSnapshot): boolean {
  const diff = diffItems(left, right);
  return (
    !diff.rarity &&
    !diff.corrupted &&
    !diff.props.length &&
    diff.stats.every((stat) => stat.kind === "kept") &&
    !typeChanged(left, right, "fractured") &&
    !typeChanged(left, right, "desecrated")
  );
}

function typeChanged(
  before: ItemSnapshot,
  after: ItemSnapshot,
  type: SnapshotStat["type"],
): boolean {
  const count = (snapshot: ItemSnapshot) =>
    snapshot.stats.filter((stat) => stat.type === type).length;
  return count(after) > count(before);
}

function guessAction(
  before: ItemSnapshot,
  after: ItemSnapshot,
  stats: readonly StatChange[],
  props: ItemDiff["props"],
): CraftAction | undefined {
  if (!before.corrupted && after.corrupted) {
    return "vaal";
  }

  const rolled = stats.filter((stat) =>
    ROLLED.has(stat.kind === "removed" ? stat.before.type : stat.after.type),
  );
  const has = (kind: StatChange["kind"]) =>
    rolled.some((change) => change.kind === kind);

  if (before.rarity !== after.rarity) {
    if (after.rarity === "magic") {
      return "transmute";
    }

    if (after.rarity !== "rare") {
      return undefined;
    }

    if (before.rarity === "normal") {
      return "alchemy";
    }

    // Essência também leva mágico a raro; as duas só acrescentam mod.
    return has("removed") ? undefined : "regal";
  }

  if (typeChanged(before, after, "fractured")) {
    return "fracture";
  }

  if (typeChanged(before, after, "desecrated")) {
    return "desecrate";
  }

  if (has("added") && has("removed")) {
    return "chaos";
  }

  if (has("added")) {
    return after.rarity === "magic" ? "augment" : "exalted";
  }

  if (has("removed")) {
    return "annul";
  }

  if (has("changed")) {
    return "divine";
  }

  const grew = (prop: SnapshotProp) =>
    props.some((part) => part.prop === prop && part.after > part.before);

  if (grew("sockets")) {
    return "socket";
  }

  if (grew("quality")) {
    return "quality";
  }

  return undefined;
}

export function diffItems(before: ItemSnapshot, after: ItemSnapshot): ItemDiff {
  const old = merged(before.stats);
  const now = merged(after.stats);
  const stats: StatChange[] = [];

  for (const [key, stat] of now) {
    const previous = old.get(key);

    if (!previous) {
      stats.push({ kind: "added", after: stat });
    } else if (
      previous.value === undefined || stat.value === undefined
        ? previous.label === stat.label
        : previous.value === stat.value
    ) {
      stats.push({ kind: "kept", after: stat });
    } else {
      stats.push({
        kind: "changed",
        before: previous,
        after: stat,
        delta:
          previous.value !== undefined && stat.value !== undefined
            ? stat.value - previous.value
            : undefined,
      });
    }
  }

  for (const [key, stat] of old) {
    if (!now.has(key)) {
      stats.push({ kind: "removed", before: stat });
    }
  }

  const order = { added: 0, removed: 1, changed: 2, kept: 3 };
  stats.sort((left, right) => order[left.kind] - order[right.kind]);

  const props = SNAPSHOT_PROPS.flatMap((prop) => {
    const value = before.props[prop] ?? 0;
    const amount = after.props[prop] ?? 0;
    return value === amount ? [] : [{ prop, before: value, after: amount }];
  });
  return {
    stats,
    props,
    rarity:
      before.rarity === after.rarity
        ? undefined
        : { before: before.rarity, after: after.rarity },
    corrupted: !before.corrupted && after.corrupted,
    action: guessAction(before, after, stats, props),
  };
}

export interface CraftHistory {
  id: number;
  steps: ItemSnapshot[];
}

export const MAX_ITEMS = 12;
export const MAX_STEPS = 60;
const DAY_MS = 24 * 60 * 60 * 1000;
/** Peça só olhada (um retrato) sai logo; craft parado fica por mais tempo. */
export const SINGLE_MAX_AGE_MS = DAY_MS;
export const CRAFT_MAX_AGE_MS = 30 * DAY_MS;

function isExpired({ steps }: CraftHistory, now: number): boolean {
  const age = now - steps[steps.length - 1].at;
  return age > (steps.length > 1 ? CRAFT_MAX_AGE_MS : SINGLE_MAX_AGE_MS);
}

/** Passou do limite: saem os passos mais antigos, menos o começo, que é a base do total. */
function trimSteps(steps: ItemSnapshot[]): ItemSnapshot[] {
  return steps.length > MAX_STEPS
    ? [steps[0], ...steps.slice(1 - MAX_STEPS)]
    : steps;
}

/**
 * Guarda um retrato no histórico. A peça já conhecida ganha um passo e vai para o começo;
 * uma peça nova abre um histórico. Peças vistas uma vez só (o Ctrl+D de cada dia) não
 * empurram para fora as que têm passos. As paradas há tempo demais saem na mesma hora.
 */
export function recordSnapshot(
  saved: readonly CraftHistory[],
  snapshot: ItemSnapshot,
): CraftHistory[] {
  const known = saved.find((history) =>
    isSameItem(history.steps[history.steps.length - 1], snapshot),
  );
  const history = saved.filter(
    (history) => history === known || !isExpired(history, snapshot.at),
  );

  if (known) {
    const last = known.steps[known.steps.length - 1];
    const steps = isSameState(last, snapshot)
      ? known.steps
      : trimSteps([...known.steps, snapshot]);
    return [
      { ...known, steps },
      ...history.filter((history) => history !== known),
    ];
  }

  const id = Math.max(0, ...saved.map((history) => history.id)) + 1;
  const next = [{ id, steps: [snapshot] }, ...history];

  if (next.length <= MAX_ITEMS) {
    return next;
  }

  let single = -1;
  next.forEach((history, i) => {
    if (i > 0 && history.steps.length === 1) {
      single = i;
    }
  });
  const drop = single > 0 ? single : next.length - 1;
  return next.filter((_, i) => i !== drop);
}
