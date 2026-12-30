import type {
  EngineModGain,
  EngineOption,
  EngineSkill,
} from "@ipc/ext/pob-engine";
import {
  spawnWeight,
  type ModTierData,
  type TierMod,
} from "../crafting/mod-tiers";
import type { Gem } from "../reference/gems";

/**
 * "O que ajuda": o que perguntar ao motor do PoB e como ler a resposta. Os ganhos são sempre em %
 * contra a build de agora.
 */

/** Abaixo disto é arredondamento da conta, não ganho. */
const NOTHING = 0.05;
export const changes = (gain: number) => Math.abs(gain) >= NOTHING;

/** Quantos ganhos ficam em destaque numa lista já ordenada. */
const TOP = 3;
export const toneAt = (position: number, gain: number) =>
  !changes(gain) ? "idle" : position < TOP && gain > 0 ? "top" : undefined;

// --- Mods -------------------------------------------------------------------

/** Peças que ninguém escolhe pelo dano da habilidade, ou que o jogo ainda não tem. */
const SKIPPED_TYPES = new Set([
  "Flask",
  "Charm",
  "Fishing Rod",
  "Prospero's Coin",
  "Transcendent Limb",
]);

/** Um mod do jogo para medir: o tier que cabe no nível, com o valor do meio da faixa. */
export interface ModProbe {
  key: string;
  /** Texto do tier, em inglês e com a faixa, para mostrar. */
  text: string;
  /** As linhas que o PoB lê, já com um valor só. */
  lines: string[];
  /** Tipos de peça em que ele sai. */
  types: string[];
}

/** "+(5-8) to Strength" → "+6.5 to Strength". O PoB lê um número, não uma faixa. */
export function middleValue(text: string): string {
  return text.replace(
    /\((-?[\d.]+)-(-?[\d.]+)\)/g,
    (_, min: string, max: string) =>
      String(Math.round(((Number(min) + Number(max)) / 2) * 10) / 10),
  );
}

/** As tags de cada tipo de peça, sem repetir: as bases de um tipo dividem poucos conjuntos. */
function tagSets(
  data: ModTierData,
): Array<{ type: string; tags: Set<string> }> {
  const seen = new Map<string, { type: string; tags: Set<string> }>();

  for (const { type, tags } of Object.values(data.bases)) {
    if (SKIPPED_TYPES.has(type)) {
      continue;
    }

    const key = `${type}|${[...tags].sort().join()}`;

    if (!seen.has(key)) {
      seen.set(key, { type, tags: new Set(tags) });
    }
  }

  return [...seen.values()];
}

/**
 * Uma família de mods por linha, no tier que cabe no nível e sai em mais tipos de peça (no empate,
 * o mais forte). Mod local, que só vale para a própria peça, fica de fora: medi-lo como se
 * valesse para o personagem daria um número errado.
 */
export function modProbes(data: ModTierData, level: number): ModProbe[] {
  const sets = tagSets(data);
  const typesOf = (mod: TierMod) => [
    ...new Set(
      sets
        .filter(({ tags }) => spawnWeight(mod, tags) > 0)
        .map((set) => set.type),
    ),
  ];
  const families = new Map<
    string,
    { best: TierMod; bestTypes: string[]; types: Set<string> }
  >();

  for (const mod of data.mods) {
    if (mod.level > level || mod.id.startsWith("Local")) {
      continue;
    }

    const types = typesOf(mod);

    if (!types.length) {
      continue;
    }

    const key = mod.stats
      .map((stat) => stat.hash)
      .sort((left, right) => left - right)
      .join();
    const family = families.get(key);

    if (!family) {
      families.set(key, { best: mod, bestTypes: types, types: new Set(types) });
      continue;
    }

    for (const type of types) {
      family.types.add(type);
    }

    const wider = types.length - family.bestTypes.length;

    if (wider > 0 || (wider === 0 && mod.level > family.best.level)) {
      family.best = mod;
      family.bestTypes = types;
    }
  }

  return [...families].map(([key, { best, types }]) => ({
    key,
    text: best.text,
    lines: middleValue(best.text).split(/\n| \/ /),
    types: [...types].sort(),
  }));
}

export interface ModRow extends ModProbe {
  damage: number;
  life: number;
}
export interface ModReport {
  /** Mudam o dano, do que mais rende ao que mais tira. */
  damage: ModRow[];
  /** Mudam a vida efetiva. Um mod pode estar nas duas. */
  life: ModRow[];
  nothing: ModRow[];
  /** O PoB não lê o texto: não dá para dizer nada deles. */
  unread: number;
}

export function modReport(
  probes: readonly ModProbe[],
  gains: readonly EngineModGain[],
): ModReport {
  const rows = probes.flatMap((probe, i) => {
    const gain = gains[i];
    return gain ? [{ ...probe, ...gain }] : [];
  });
  return {
    damage: rows
      .filter((row) => changes(row.damage))
      .sort((left, right) => right.damage - left.damage),
    life: rows
      .filter((row) => changes(row.life))
      .sort((left, right) => right.life - left.life),
    nothing: rows.filter((row) => !changes(row.damage) && !changes(row.life)),
    unread: probes.length - rows.length,
  };
}

// --- Habilidades e reforços ---------------------------------------------------

/** As de mais dano primeiro; depois, as que rendem à principal; por fim, as que o PoB não mede. */
export function sortSkills(skills: readonly EngineSkill[]): EngineSkill[] {
  return [...skills].sort(
    (left, right) =>
      right.damage - left.damage ||
      (right.helps?.gain ?? 0) - (left.helps?.gain ?? 0),
  );
}

/** O reforço que sai por padrão: o que menos muda o dano hoje. */
export function weakestSlot(skill: EngineSkill): number | undefined {
  return [...skill.supports].sort((left, right) => left.gain - right.gain)[0]
    ?.slot;
}

/**
 * Até que nível de gema bruta mostrar: o maior que a pessoa já usa ou que o guia pede agora.
 * Assim a lista não abre com gemas que ela ainda não consegue cortar.
 */
export function usableTier(
  gems: ReadonlyMap<string, Gem>,
  names: Iterable<string>,
): number {
  let tier = 1;

  for (const name of names) {
    const gem = gems.get(name);

    if (gem?.support && gem.tier) {
      tier = Math.max(tier, gem.tier);
    }
  }

  return tier;
}

export interface SupportRow extends EngineOption {
  tier?: number;
  /** O guia usa este reforço nesta habilidade. */
  inGuide: boolean;
}
export interface SupportReport {
  /** Os que rendem mais e, rendam ou não, todos os do guia. */
  better: SupportRow[];
  /** Servem na habilidade, mas não mudam o número do dano. */
  same: SupportRow[];
  /** Tirariam dano. */
  worse: number;
  /** Escondidos por pedirem uma gema bruta acima de `maxTier`. */
  above: number;
  /** Escondidos por não saírem de gema bruta (linhagem e outros). */
  uncuttable: number;
}

export function supportReport(
  options: readonly EngineOption[],
  gems: ReadonlyMap<string, Gem>,
  filter: {
    maxTier: number;
    /** Mostra também os que não saem de gema bruta. */
    uncuttable: boolean;
    guide: ReadonlySet<string>;
  },
): SupportReport {
  const report: SupportReport = {
    better: [],
    same: [],
    worse: 0,
    above: 0,
    uncuttable: 0,
  };

  for (const option of options) {
    const gem = gems.get(option.name);

    // Sem nome no jogo não dá para procurar nem comprar.
    if (!gem) {
      continue;
    }

    const tier = gem.tier ?? undefined;
    const inGuide = filter.guide.has(option.name);

    if (inGuide) {
      report.better.push({ ...option, tier, inGuide });
      continue;
    }

    if (!tier && !filter.uncuttable) {
      report.uncuttable++;
      continue;
    }

    if (tier && tier > filter.maxTier) {
      report.above++;
      continue;
    }

    const row = { ...option, tier, inGuide };

    if (!changes(option.gain)) {
      report.same.push(row);
    } else if (option.gain > 0) {
      report.better.push(row);
    } else {
      report.worse++;
    }
  }

  report.better.sort((left, right) => right.gain - left.gain);
  report.same.sort((left, right) => left.name.localeCompare(right.name));
  return report;
}

/** Abaixo disto do dano da mais forte, a porcentagem alta engana. */
const WEAK_SHARE = 1 / 3;

export interface GainCaution {
  /** A mais forte da build, quando esta habilidade faz pouco dano perto dela. */
  stronger?: EngineSkill;
  /** O reforço que sai baixa o dano: está ali por outro motivo. */
  guards?: string;
}

/** O que a porcentagem de uma troca de reforço não conta sozinha. */
export function gainCaution(
  skill: EngineSkill,
  skills: readonly EngineSkill[],
  /** O encaixe que sai; 0 é pôr a mais. */
  slot: number,
): GainCaution {
  const top = skills.reduce(
    (result, right) => (right.damage > result.damage ? right : result),
    skill,
  );
  const leaving = skill.supports.find((support) => support.slot === slot);
  return {
    stronger:
      skill.damage > 0 && skill.damage < top.damage * WEAK_SHARE
        ? top
        : undefined,
    guards:
      leaving && leaving.gain < 0 && changes(leaving.gain)
        ? leaving.name
        : undefined,
  };
}

/** Quanto de dano, em número, a porcentagem representa. */
export const damageAdded = (skill: EngineSkill, gain: number): number =>
  Math.round((skill.damage * gain) / 100);

/**
 * A troca numa habilidade de pouco dano: a porcentagem é dela, e `share` é a mesma conta na régua
 * da mais forte. A razão entre as duas diz o tamanho da habilidade.
 */
export function isWeakGain({
  damage,
  share,
  own,
}: {
  damage: number;
  share: number;
  own: boolean;
}): boolean {
  return own && changes(damage) && share / damage < WEAK_SHARE;
}
