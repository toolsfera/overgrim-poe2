import type { Finding } from "./fundamentals";
import type { CharacterSnapshot } from "./types";
import type { Gem } from "../reference/gems";
import { priorityFor } from "../build-plan/slot-priorities";
import type { StatPriority } from "../build-plan/stat-priority";

/**
 * Encaixe de um item na build escolhida: quais mods do item cobrem o que falta nela.
 * Regras explicáveis (nada de nota mágica): cada linha diz o mod e o motivo.
 */

/** Um mod do item: texto como o EE2 mostra e as refs em inglês dos stats dele. */
export interface ItemModForFit {
  label: string;
  refs: string[];
}

/** O que a build informa: personagem, achados do verificador e tags das gemas ativas. */
export interface BuildForFit {
  character: CharacterSnapshot;
  findings: Finding[];
  /** Tags/tipos (em inglês) de cada gema ativa e ligada, pelo nome da gema. */
  gemTags: Map<string, string[]>;
  /** "Stat Priority" do guia para o lugar deste item (vazio sem guia). */
  priorities?: readonly StatPriority[];
}

export type FitReason =
  | { kind: "res"; element: "fire" | "cold" | "lightning"; missing: number }
  | { kind: "chaos"; value: number; target: number }
  | { kind: "pool"; pool: number; expected: number }
  | { kind: "spirit"; missing: number }
  | { kind: "gem-level"; gems: string[] }
  /** O guia pede este stat neste lugar; 1 = o mais importante. */
  | { kind: "priority"; rank: number; text: string };

export interface FitLine {
  label: string;
  reasons: FitReason[];
}

const ELEMENT_WORD = {
  fire: "Fire",
  cold: "Cold",
  lightning: "Lightning",
} as const;

/** "+#% to Fire Resistance", "...Fire and Cold Resistances", "...all Elemental Resistances". */
function coversElement(ref: string, element: keyof typeof ELEMENT_WORD) {
  if (!/Resistances?\b/.test(ref) || /Chaos/.test(ref)) {
    return false;
  }

  return (
    /all Elemental Resistances/.test(ref) ||
    new RegExp(`\\b${ELEMENT_WORD[element]}\\b`).test(ref)
  );
}

/** Vida e ES do personagem: máximo, ou o % local da peça ("increased Armour and Energy Shield"). */
const POOL_REF =
  /maximum Life(?! as )|maximum Energy Shield|increased (?:[A-Za-z]+ and )?Energy Shield$/;
/** Stats de outro alvo (aliados, lacaios, inimigos) ou de penetração não cobrem o personagem. */
const OTHER_TARGET = /^(?:Allies|Minions|Enemies|Totems)\b|Penetrat/;
const SPIRIT_REF = /to Spirit\b/;
/** Número negativo no texto do mod; "(10-20)" é uma faixa, não uma perda. */
export const LOSS = /(?:^|\s)[-−]\d/;
/** "+# to Level of all Minion Skills", "...all Lightning Spell Skills". */
const GEM_LEVEL_REF = /to Level of all ([A-Za-z]+)(?: (Spell))? Skills/;

export function buildFit(mods: ItemModForFit[], build: BuildForFit): FitLine[] {
  const gaps = buildGaps(build);
  const lines: FitLine[] = [];

  for (const mod of mods) {
    // "-15% de vida máxima" fala de vida, mas piora a build.
    if (LOSS.test(mod.label)) {
      continue;
    }

    const reasons = mod.refs.flatMap((ref) => reasonsFor(ref, gaps, build));
    const unique = dedupeReasons(reasons);

    if (unique.length) {
      lines.push({ label: mod.label, reasons: unique });
    }
  }

  return lines;
}

/** O que falta na build, pelos achados do verificador. */
export interface Gaps {
  res: Array<Extract<FitReason, { kind: "res" }>>;
  chaos?: Extract<FitReason, { kind: "chaos" }>;
  pool?: Extract<FitReason, { kind: "pool" }>;
  spirit?: Extract<FitReason, { kind: "spirit" }>;
}

/**
 * Tipo, tags e tipos de habilidade de cada gema ativa ligada na build, pelo nome:
 * é o que diz se "+1 ao nível de gemas de lacaio" serve.
 */
export function buildGemTags(
  character: CharacterSnapshot,
  gems: readonly Gem[],
): Map<string, string[]> {
  const byName = new Map(gems.map((gem) => [gem.name, gem]));
  const out = new Map<string, string[]>();

  for (const group of character.skills) {
    if (!group.enabled) {
      continue;
    }

    for (const gem of group.gems) {
      if (!gem.enabled || gem.isSupport) {
        continue;
      }

      const data = byName.get(gem.name);

      if (data) {
        out.set(gem.name, [data.type, ...data.tags, ...data.skillTypes]);
      }
    }
  }

  return out;
}

export function buildGaps(build: BuildForFit): Gaps {
  const gaps: Gaps = { res: [] };

  for (const finding of build.findings) {
    const params = finding.params;

    if (finding.kind === "elemental-res-below-cap") {
      const element = String(params.element) as keyof typeof ELEMENT_WORD;

      if (element in ELEMENT_WORD) {
        gaps.res.push({
          kind: "res",
          element,
          missing: Number(params.missing),
        });
      }
    } else if (finding.kind === "chaos-res-low") {
      gaps.chaos = {
        kind: "chaos",
        value: Number(params.value),
        target: Number(params.target),
      };
    } else if (finding.kind === "pool-low") {
      gaps.pool = {
        kind: "pool",
        pool: Number(params.pool),
        expected: Number(params.expected),
      };
    }
  }

  const unreserved = build.character.stats.spiritUnreserved;

  if (typeof unreserved === "number" && unreserved < 0) {
    gaps.spirit = { kind: "spirit", missing: -unreserved };
  }

  return gaps;
}

/**
 * Lacunas da build que um texto de stat cobre. Aceita a ref do trade ("+# to maximum Life")
 * ou o texto de um mod de essência ("+(30-39) to maximum Life").
 */
export function reasonsFor(
  ref: string,
  gaps: Gaps,
  build: BuildForFit,
): FitReason[] {
  // O guia vem primeiro: ele pode pedir até stat de aliado (build de lacaios).
  const priority = build.priorities?.length
    ? priorityFor(ref, build.priorities)
    : undefined;
  const fromGuide: FitReason[] = priority
    ? [{ kind: "priority", rank: priority.rank, text: priority.text }]
    : [];

  if (OTHER_TARGET.test(ref)) {
    return fromGuide;
  }

  const out: FitReason[] = [...fromGuide];
  out.push(...gaps.res.filter((result) => coversElement(ref, result.element)));

  if (gaps.chaos && /Chaos Resistance/.test(ref)) {
    out.push(gaps.chaos);
  }

  if (gaps.pool && POOL_REF.test(ref)) {
    out.push(gaps.pool);
  }

  if (gaps.spirit && SPIRIT_REF.test(ref)) {
    out.push(gaps.spirit);
  }

  const level = GEM_LEVEL_REF.exec(ref);

  if (level) {
    const [, category, spell] = level;
    const gems = [...build.gemTags]
      .filter(
        ([, tags]) =>
          tags.includes(category) && (!spell || tags.includes(spell)),
      )
      .map(([name]) => name);

    if (gems.length) {
      out.push({ kind: "gem-level", gems });
    }
  }

  return out;
}

/**
 * Quanto um conjunto de motivos ajuda a build, para ordenar anúncios. A prioridade 1 do
 * guia vale 1, a 2 vale 1/2, a 3 vale 1/3...; uma lacuna da build vale 1/2.
 */
export function fitWeight(reasons: readonly FitReason[]): number {
  return reasons.reduce(
    (sum, reason) =>
      sum + (reason.kind === "priority" ? 1 / Math.max(1, reason.rank) : 0.5),
    0,
  );
}

export function dedupeReasons(reasons: FitReason[]): FitReason[] {
  const seen = new Set<string>();
  return reasons.filter((reason) => {
    const key = JSON.stringify(reason);

    if (seen.has(key)) {
      return false;
    }

    seen.add(key);
    return true;
  });
}
