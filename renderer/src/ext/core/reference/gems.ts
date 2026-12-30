import type { Result } from "neverthrow";
import {
  asObject,
  FieldError,
  optionalNumber,
  optionalString,
  readJson,
  requiredString,
  type JsonReadError,
} from "../shared/json-reader";

export type GemAttribute = "str" | "dex" | "int";

/** Uma gema como sai do jogo (public/ext-data/reference/gems.json). */
export interface Gem {
  /** Nome em inglês: chave para o nome no idioma e o ícone nos dados do EE2. */
  name: string;
  /** Tipo do jogo em inglês: Spell, Attack, Support, Buff, Minion... */
  type: string;
  support: boolean;
  /** Tags como aparecem na gema, em inglês. */
  tags: string[];
  /** Armas que a habilidade pede, em inglês (classes de item). */
  weapons: string[];
  /** Parte de cada atributo no requisito, em %. */
  str: number;
  dex: number;
  int: number;
  tier: number;
  /** Grupos em que ela aparece na lista de corte do jogo ("Elemental", "Occult"). */
  groups: string[];
  maxLevel: number;
  /** Família de suportes (I, II, III da mesma linha). */
  family: string | null;
  description: string | null;
  /** Habilidade: tipos do jogo (Spell, Projectile...) que decidem que suporte serve nela. */
  skillTypes: string[];
  /** Habilidade que cria lacaios: tipos das habilidades dos lacaios. */
  minionTypes: string[];
  /** Suporte: tipos que a habilidade precisa ter, em notação pós-fixa (AND, OR, NOT). */
  require: string[];
  /** Suporte: tipos que impedem o uso, na mesma notação. */
  exclude: string[];
  /** Suporte que não olha os tipos dos lacaios. */
  ignoreMinionTypes: boolean;
  /** Habilidade que não aceita suporte. */
  cannotBeSupported: boolean;
}

function strings(raw: unknown, path: string): string[] {
  if (raw === undefined) {
    return [];
  }

  if (!Array.isArray(raw) || raw.some((value) => typeof value !== "string")) {
    throw new FieldError(path, "string[]");
  }

  return raw as string[];
}

export function parseGems(json: string): Result<Gem[], JsonReadError> {
  return readJson(json, (raw) => {
    const root = asObject(raw, "$");

    if (!Array.isArray(root.gems)) {
      throw new FieldError("$.gems", "array");
    }

    return root.gems.map((gem, i) => {
      const path = `$.gems[${i}]`;
      const obj = asObject(gem, path);
      return {
        name: requiredString(obj, "name", path),
        type: requiredString(obj, "type", path),
        support: obj.support === true,
        tags: strings(obj.tags, `${path}.tags`),
        weapons: strings(obj.weapons, `${path}.weapons`),
        str: optionalNumber(obj, "str", path) ?? 0,
        dex: optionalNumber(obj, "dex", path) ?? 0,
        int: optionalNumber(obj, "int", path) ?? 0,
        tier: optionalNumber(obj, "tier", path) ?? 0,
        groups: strings(obj.groups, `${path}.groups`),
        maxLevel: optionalNumber(obj, "maxLevel", path) ?? 1,
        family: optionalString(obj, "family", path) ?? null,
        description: optionalString(obj, "description", path) ?? null,
        skillTypes: strings(obj.skillTypes, `${path}.skillTypes`),
        minionTypes: strings(obj.minionTypes, `${path}.minionTypes`),
        require: strings(obj.require, `${path}.require`),
        exclude: strings(obj.exclude, `${path}.exclude`),
        ignoreMinionTypes: obj.ignoreMinionTypes === true,
        cannotBeSupported: obj.cannotBeSupported === true,
      };
    });
  });
}

/**
 * Gemas que não se cortam: o jogo troca o nome da cortada quando ela prende um monstro. Procurar
 * "Espectro" na lista do jogo não acha nada; lá ela se chama "Vincular Espectro".
 */
const CUT_AS: Readonly<Record<string, string>> = {
  Spectre: "Bind Spectre",
  Companion: "Tame Beast",
};
/** O nome (em inglês) que se procura na lista de gemas do jogo. */
export function gemToCut(name: string): string {
  const mould = name.split(": ")[0];
  return Object.hasOwn(CUT_AS, mould) ? CUT_AS[mould] : name;
}

/** Atributo principal da gema (o de maior parte); null se não pede nenhum. */
export function gemAttribute(gem: Gem): GemAttribute | null {
  const parts: [GemAttribute, number][] = [
    ["str", gem.str],
    ["dex", gem.dex],
    ["int", gem.int],
  ];
  const [best] = parts.sort((left, right) => right[1] - left[1]);
  return best[1] > 0 ? best[0] : null;
}

export type GemKind = "skill" | "support";

export interface GemFilter {
  kind: GemKind | null;
  attribute: GemAttribute | null;
}

/** Filtra por habilidade ou suporte e pelo atributo principal. */
export function filterGems(list: Gem[], filter: GemFilter): Gem[] {
  return list.filter(
    (gem) =>
      (!filter.kind || (filter.kind === "support") === gem.support) &&
      (!filter.attribute || gemAttribute(gem) === filter.attribute),
  );
}

/**
 * Ordem do guia: tier (o nível da gema bruta que a dá), depois o nome. Sem
 * tier (linhagem e afins, que não saem de gema bruta) vai para o fim.
 */
export function sortGems(list: Gem[], label: (gem: Gem) => string): Gem[] {
  const rank = (gem: Gem) =>
    gem.tier > 0 ? gem.tier : Number.MAX_SAFE_INTEGER;
  return [...list].sort(
    (left, right) =>
      rank(left) - rank(right) || label(left).localeCompare(label(right)),
  );
}
