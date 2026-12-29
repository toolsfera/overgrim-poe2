import { expMultiplier } from "./campaign-progress";

/** A partir de quanto (%) a área ainda "vale" para subir de nível. */
export const GOOD_XP = 90;
const MAX_AREA = 90;

export interface XpRange {
  /** Área mais fraca que ainda rende GOOD_XP. */
  low: number;
  /** Área mais forte sem penalidade nenhuma. */
  high: number;
}

/** Níveis de área que rendem bem para o nível do personagem. */
export function goodXpAreas(charLevel: number): XpRange {
  let low = charLevel;

  while (low > 1 && expMultiplier(charLevel, low - 1) >= GOOD_XP) {
    low--;
  }

  let high = charLevel;

  while (high < MAX_AREA && expMultiplier(charLevel, high + 1) >= 100) {
    high++;
  }

  return { low, high };
}

export type XpAdvice = "good" | "too-low" | "too-high";

/** O que fazer com a área atual: ficar, ir para uma mais forte ou esperar uns níveis. */
export function xpAdvice(charLevel: number, areaLevel: number): XpAdvice {
  if (expMultiplier(charLevel, areaLevel) >= GOOD_XP) {
    return "good";
  }

  return areaLevel < charLevel ? "too-low" : "too-high";
}

export interface XpCell {
  level: number;
  good: boolean;
  /** Área atual; fora da régua, fica na ponta mais próxima. */
  here: boolean;
}

/** Níveis mostrados antes e depois da faixa boa. */
const RULER_MARGIN = 6;

/** A régua do widget: um quadrado por nível de área em volta da faixa que rende bem. */
export function xpRuler(charLevel: number, areaLevel: number): XpCell[] {
  const { low, high } = goodXpAreas(charLevel);
  const from = Math.max(1, low - RULER_MARGIN);
  const to = high + RULER_MARGIN;
  const here = Math.min(to, Math.max(from, areaLevel));
  return Array.from({ length: to - from + 1 }, (_, i) => {
    const level = from + i;
    return { level, good: level >= low && level <= high, here: level === here };
  });
}
