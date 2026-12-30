import type { ModTierData } from "../crafting/mod-tiers";

/**
 * O tipo de peça que o guia usa neste lugar, quando não é o desta: foco onde ele quer escudo.
 * `undefined` = é do tipo certo, ou não dá para dizer.
 */
export function guidePieceType(
  tiers: Pick<ModTierData, "bases">,
  base: string | undefined,
  /** As bases do guia para os lugares em que esta peça cabe. */
  wanted: readonly string[],
): string | undefined {
  const mine = base && tiers.bases[base]?.type;
  const types = wanted.flatMap((name) => tiers.bases[name]?.type ?? []);

  if (!mine || !types.length || types.includes(mine)) {
    return undefined;
  }

  return types[0];
}
