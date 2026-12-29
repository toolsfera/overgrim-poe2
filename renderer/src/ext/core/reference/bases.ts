import type { Result } from "neverthrow";
import {
  asObject,
  FieldError,
  optionalNumber,
  optionalString,
  readJson,
  requiredNumber,
  requiredString,
  type JsonObject,
  type JsonReadError,
} from "../shared/json-reader";

export const DAMAGE_KINDS = [
  "physical",
  "fire",
  "cold",
  "lightning",
  "chaos",
] as const;
export type DamageKind = (typeof DAMAGE_KINDS)[number];

/** Colunas numéricas da tabela de bases (ordenáveis). */
export const BASE_STATS = [
  "armour",
  "evasion",
  "energyShield",
  "block",
  "movement",
  "damage",
  "crit",
  "aps",
  "dps",
  "reload",
  "life",
  "mana",
  "duration",
  "charges",
] as const;
export type BaseStat = (typeof BASE_STATS)[number];

export interface BaseDamage {
  kind: DamageKind;
  min: number;
  max: number;
}

/** Uma base de item como sai do jogo (gerada de public/ext-data/reference/bases.json). */
export interface BaseItem {
  /** Nome em inglês: chave para o nome no idioma e o ícone nos dados do EE2. */
  name: string;
  type: string;
  subType: string | null;
  level: number;
  str: number;
  dex: number;
  int: number;
  sockets: number;
  implicits: string[];
  damage: BaseDamage[];
  stats: Partial<Record<BaseStat, number>>;
  /** Cargas gastas por uso (frascos e amuletos); o máximo fica em `stats.charges`. */
  chargesUsed: number | null;
  /** O que o amuleto (charm) dá enquanto ativo, em inglês. */
  buffs: string[];
}

function strings(raw: unknown, path: string): string[] {
  if (raw === undefined) {
    return [];
  }

  if (!Array.isArray(raw) || raw.some((v) => typeof v !== "string")) {
    throw new FieldError(path, "string[]");
  }

  return raw as string[];
}

function optionalObject(
  obj: JsonObject,
  key: string,
  path: string,
): JsonObject {
  return obj[key] === undefined ? {} : asObject(obj[key], `${path}.${key}`);
}

function readDamage(w: JsonObject, path: string): BaseDamage[] {
  const out: BaseDamage[] = [];

  for (const kind of DAMAGE_KINDS) {
    const raw = w[kind];

    if (raw === undefined) {
      continue;
    }

    if (
      !Array.isArray(raw) ||
      raw.length !== 2 ||
      raw.some((v) => typeof v !== "number")
    ) {
      throw new FieldError(`${path}.${kind}`, "[number, number]");
    }

    out.push({ kind, min: raw[0] as number, max: raw[1] as number });
  }

  return out;
}

const round = (n: number, digits: number) => {
  const f = 10 ** digits;
  return Math.round(n * f) / f;
};

/** Dano médio por golpe somando todos os tipos. */
export function averageHit(damage: BaseDamage[]): number {
  return damage.reduce((sum, d) => sum + (d.min + d.max) / 2, 0);
}

function readBase(raw: unknown, path: string): BaseItem {
  const obj = asObject(raw, path);
  const a = optionalObject(obj, "armour", path);
  const w = optionalObject(obj, "weapon", path);
  const f = optionalObject(obj, "flask", path);
  const damage = readDamage(w, `${path}.weapon`);
  const aps = optionalNumber(w, "aps", `${path}.weapon`);
  const stats: Partial<Record<BaseStat, number>> = {
    armour: optionalNumber(a, "armour", `${path}.armour`),
    evasion: optionalNumber(a, "evasion", `${path}.armour`),
    energyShield: optionalNumber(a, "energyShield", `${path}.armour`),
    block: optionalNumber(a, "block", `${path}.armour`),
    movement: optionalNumber(a, "movement", `${path}.armour`),
    damage: damage.length ? round(averageHit(damage), 1) : undefined,
    crit: optionalNumber(w, "crit", `${path}.weapon`),
    aps,
    dps: damage.length && aps ? round(averageHit(damage) * aps, 1) : undefined,
    reload: optionalNumber(w, "reload", `${path}.weapon`),
    life: optionalNumber(f, "life", `${path}.flask`),
    mana: optionalNumber(f, "mana", `${path}.flask`),
    duration: optionalNumber(f, "duration", `${path}.flask`),
    charges: optionalNumber(f, "chargesMax", `${path}.flask`),
  };

  for (const key of BASE_STATS) {
    if (stats[key] === undefined) {
      Reflect.deleteProperty(stats, key);
    }
  }

  return {
    name: requiredString(obj, "name", path),
    type: requiredString(obj, "type", path),
    subType: optionalString(obj, "subType", path) ?? null,
    level: requiredNumber(obj, "level", path),
    str: optionalNumber(obj, "str", path) ?? 0,
    dex: optionalNumber(obj, "dex", path) ?? 0,
    int: optionalNumber(obj, "int", path) ?? 0,
    sockets: optionalNumber(obj, "sockets", path) ?? 0,
    implicits: strings(obj.implicits, `${path}.implicits`),
    damage,
    stats,
    chargesUsed: optionalNumber(f, "chargesUsed", `${path}.flask`) ?? null,
    buffs: strings(f.buff, `${path}.flask.buff`),
  };
}

export function parseBaseData(json: string): Result<BaseItem[], JsonReadError> {
  return readJson(json, (raw) => {
    const root = asObject(raw, "$");

    if (!Array.isArray(root.bases)) {
      throw new FieldError("$.bases", "array");
    }

    return root.bases.map((b, i) => readBase(b, `$.bases[${i}]`));
  });
}

/**
 * Variantes da liga (Runeforged, Runemastered): repetem a base comum com
 * outra arte. Ficam escondidas por padrão para a tabela não dobrar de tamanho.
 */
export function isRunicVariant(name: string): boolean {
  return /^(Runeforged|Runemastered) /.test(name);
}

/** Classes que têm bases, com a contagem de cada uma. */
export function baseClasses(list: BaseItem[]): Map<string, number> {
  const out = new Map<string, number>();

  for (const b of list) {
    out.set(b.type, (out.get(b.type) ?? 0) + 1);
  }

  return out;
}

/** Colunas numéricas que fazem sentido para estas bases (alguma tem valor). */
export function statColumns(list: BaseItem[]): BaseStat[] {
  return BASE_STATS.filter((s) => list.some((b) => b.stats[s] !== undefined));
}

export type BaseSortKey = BaseStat | "level" | "name";

/**
 * Ordena as bases por uma coluna. Sem valor vai para o fim; empate cai no
 * nível e depois no nome, para a ordem ser estável entre cliques.
 */
export function sortBases(
  list: BaseItem[],
  key: BaseSortKey,
  direction: "asc" | "desc",
  label: (b: BaseItem) => string = (b) => b.name,
): BaseItem[] {
  const sign = direction === "asc" ? 1 : -1;
  const value = (b: BaseItem) =>
    key === "level" ? b.level : key === "name" ? 0 : b.stats[key];
  return [...list].sort((a, b) => {
    if (key === "name") {
      return sign * label(a).localeCompare(label(b));
    }

    const va = value(a);
    const vb = value(b);

    if (va === undefined && vb !== undefined) {
      return 1;
    }

    if (vb === undefined && va !== undefined) {
      return -1;
    }

    if (va !== undefined && vb !== undefined && va !== vb) {
      return sign * (va - vb);
    }

    return a.level - b.level || label(a).localeCompare(label(b));
  });
}
