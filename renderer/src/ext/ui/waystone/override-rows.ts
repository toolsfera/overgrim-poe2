import type { DangerRule } from "../../core/waystone/evaluate-waystone";
import type { UserModOverride } from "../../core/waystone/types";

export interface OverrideRowMod {
  statRef: string;
  text: string;
}

export interface OverrideRow<M extends OverrideRowMod = OverrideRowMod> {
  mod: M;
  presetRule?: DangerRule;
  override?: UserModOverride;
}

export const MAX_OVERRIDE_ROWS = 80;

/**
 * Linhas do editor de ajustes por mod. Sem busca, só os mods que o usuário já
 * mudou: a lista inteira (dezenas de "igual ao preset") é ruído. Com busca, os
 * mods que batem com todas as palavras, ajustados e marcados por preset primeiro.
 */
export function overrideRows<M extends OverrideRowMod>(
  mods: M[],
  search: string,
  presetRules: Map<string, DangerRule>,
  overrides: UserModOverride[],
): { rows: OverrideRow<M>[]; total: number } {
  const byRef = new Map(
    overrides.map((override) => [override.statRef, override]),
  );
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);

  const matching = mods
    .filter((mod) =>
      words.length
        ? words.every((word) => mod.text.toLowerCase().includes(word))
        : byRef.has(mod.statRef),
    )
    .map((mod) => ({
      mod,
      presetRule: presetRules.get(mod.statRef),
      override: byRef.get(mod.statRef),
    }))
    .sort((left, right) => rank(right) - rank(left));

  return {
    rows: matching.slice(0, MAX_OVERRIDE_ROWS),
    total: matching.length,
  };
}

function rank(row: OverrideRow): number {
  return (row.override ? 2 : 0) + (row.presetRule ? 1 : 0);
}
