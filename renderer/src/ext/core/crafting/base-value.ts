import type { RareVerdict } from "../pricing/rare-estimate";

/**
 * "Vale guardar?" de relance no Ctrl+E: quanto o item vale para a build escolhida e
 * para vender, com os motivos. Regras simples e explicáveis, sem preço: serve para
 * não descartar base boa nem item que vale consultar no trade.
 */
export type ValueLevel = "keep" | "maybe" | "low";

export interface BaseValueInput {
  rarity: "normal" | "magic" | "rare";
  itemLevel?: number;
  quality?: number;
  /** Aceita crafting (não corrompido nem travado). */
  canCraft: boolean;
  /** Mod fraturado: `sought` = bom o bastante para alguém comprar a base por ele. */
  fractured?: "sought" | "weak";
  /** É a base que o guia pede para o lugar. */
  guideBase: boolean;
  /** A base concede uma habilidade (ex.: cetro do Guerreiro Esquelético). */
  grantsSkill: boolean;
  /** Defesas batem com a dica do guia (ES para Int...); `undefined` = não se aplica. */
  defenceFits?: boolean;
  openPrefixes: number;
  openSuffixes: number;
  /** Mods que já servem para a build. */
  usefulMods: number;
  /** Indicativo local de raros (`estimateRare`), só para raros com tiers. */
  rareVerdict?: RareVerdict;
  /** A partir deste nível do item rolam os melhores tiers. */
  topItemLevel: number;
  /** Nível do preço que uma busca no trade já mostrou; manda na estimativa. */
  seenPrice?: ValueLevel;
}

export type ValueReasonKey =
  | "guide_base"
  | "grants_skill"
  | "defence_fits"
  | "defence_off"
  | "useful_mods"
  | "room"
  | "no_room"
  | "high_ilvl"
  | "low_ilvl"
  | "fractured"
  | "fractured_weak"
  | "seen_price"
  | "quality"
  | "locked"
  | "rare_promising"
  | "rare_check"
  | "rare_vendor";

export interface ValueReason {
  side: "build" | "market";
  key: ValueReasonKey;
  good: boolean;
  params?: Record<string, number>;
}

export interface BaseValue {
  build: ValueLevel;
  market: ValueLevel;
  /** Guardar se serve para a build ou se pode valer algo no trade. */
  keep: boolean;
  reasons: ValueReason[];
}

const QUALITY_BONUS_AT = 20;

export function baseValue(input: BaseValueInput): BaseValue {
  const reasons: ValueReason[] = [];
  const add = (
    side: ValueReason["side"],
    key: ValueReasonKey,
    good: boolean,
    params?: Record<string, number>,
  ) => reasons.push({ side, key, good, ...(params ? { params } : {}) });

  // Build: a base certa e o que ainda dá para pôr nela.
  let build = 0;

  if (input.guideBase) {
    build += 2;
    add("build", "guide_base", true);
  }

  if (input.grantsSkill && input.guideBase) {
    build += 1;
    add("build", "grants_skill", true);
  }

  if (input.defenceFits === true && !input.guideBase) {
    build += 1;
    add("build", "defence_fits", true);
  } else if (input.defenceFits === false) {
    build -= 1;
    add("build", "defence_off", false);
  }

  if (input.usefulMods) {
    build += Math.min(input.usefulMods, 3);
    add("build", "useful_mods", true, { count: input.usefulMods });
  }

  const open = input.openPrefixes + input.openSuffixes;

  if (input.canCraft && open > 0) {
    build += open >= 2 ? 1 : 0;
    add("build", "room", true, {
      prefixes: input.openPrefixes,
      suffixes: input.openSuffixes,
    });
  } else if (input.canCraft && input.rarity === "rare") {
    add("build", "no_room", false);
  }

  // Mercado: o que faz alguém pagar pela peça.
  let market = 0;

  if (!input.canCraft) {
    // O raro pronto ainda se vende como está; a base travada, não.
    market -= input.rarity === "rare" ? 1 : 2;
    add("market", "locked", false);
  }

  if (input.rarity === "rare" && input.rareVerdict) {
    market += { promising: 3, check: 1, vendor: 0 }[input.rareVerdict];
    add("market", `rare_${input.rareVerdict}`, input.rareVerdict !== "vendor");
  }

  const ilvl = input.itemLevel ?? 0;

  if (input.rarity !== "rare" && input.canCraft) {
    if (ilvl >= input.topItemLevel) {
      market += 1;
      add("market", "high_ilvl", true, { level: ilvl });
    } else if (ilvl) {
      add("market", "low_ilvl", false, {
        level: ilvl,
        top: input.topItemLevel,
      });
    }
  }

  if (input.fractured === "sought") {
    market += 1;
    add("market", "fractured", true);
  } else if (input.fractured) {
    add("market", "fractured_weak", false);
  }

  if ((input.quality ?? 0) >= QUALITY_BONUS_AT && input.rarity !== "rare") {
    market += 1;
    add("market", "quality", true, { quality: input.quality ?? 0 });
  }

  const buildLevel: ValueLevel =
    build >= 3 ? "keep" : build >= 1 ? "maybe" : "low";
  const estimated: ValueLevel =
    market >= 2 ? "keep" : market >= 1 ? "maybe" : "low";
  const marketLevel = input.seenPrice ?? estimated;

  if (input.seenPrice) {
    // Com um preço de verdade, os palpites só confundiriam.
    const guesses = reasons.filter((reason) => reason.side === "market");

    for (const guess of guesses) {
      reasons.splice(reasons.indexOf(guess), 1);
    }

    add("market", "seen_price", input.seenPrice !== "low");
  }

  return {
    build: buildLevel,
    market: marketLevel,
    keep: buildLevel !== "low" || marketLevel !== "low",
    reasons,
  };
}

const RANK: Record<ValueLevel, number> = { low: 0, maybe: 1, keep: 2 };

/** Como a avaliação mudou de um mod para o outro: -1 caiu, 0 igual, 1 subiu. */
export function valueTrend(before: ValueLevel, after: ValueLevel): -1 | 0 | 1 {
  return Math.sign(RANK[after] - RANK[before]) as -1 | 0 | 1;
}

/** "Int", "Str/Int" → defesas esperadas: Str = armadura, Dex = evasão, Int = ES. */
export function defencesFor(hint: string | undefined): Set<string> | undefined {
  if (!hint) {
    return undefined;
  }

  const map: Record<string, string> = { str: "ar", dex: "ev", int: "es" };
  const out = new Set(
    hint
      .toLowerCase()
      .split("/")
      .map((part) => map[part.trim()])
      .filter(Boolean),
  );
  return out.size ? out : undefined;
}
