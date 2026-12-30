export type TierGrade = "weak" | "fair" | "good" | "top";

/** Só o T1 é `top`; o resto divide a escada da base em três partes. */
export function tierGrade(rank: number, total: number): TierGrade {
  if (total <= 1 || rank <= 1) {
    return "top";
  }

  const ratio = (total - Math.min(rank, total)) / (total - 1);
  return ratio >= 0.66 ? "good" : ratio >= 0.33 ? "fair" : "weak";
}
