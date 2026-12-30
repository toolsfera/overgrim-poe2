import type { WaystoneWeights } from "./types";

export type Band = "low" | "medium" | "high";

/** Faixa do score de valor: é o que o usuário vê; o número fica só na dica. */
export function valueBand(score: number, weights: WaystoneWeights): Band {
  const { mediumAt, highAt } = weights.value.bands;

  if (score >= highAt) {
    return "high";
  }

  if (score >= mediumAt) {
    return "medium";
  }

  return "low";
}
