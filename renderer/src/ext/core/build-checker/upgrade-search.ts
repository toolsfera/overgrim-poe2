import type { Finding } from "./fundamentals";
import type { CharacterStats } from "./types";

const RESISTANCE_STATS = {
  fire: "#% total to Fire Resistance",
  cold: "#% total to Cold Resistance",
  lightning: "#% total to Lightning Resistance",
  chaos: "#% total to Chaos Resistance",
} as const;

export type UpgradeTargetId =
  keyof typeof RESISTANCE_STATS | "life" | "energy-shield";
export interface UpgradeTarget {
  id: UpgradeTargetId;
  ref: string;
  min: number;
}

/** O filtro sugerido cobre parte da lacuna. O jogador decide o mínimo que cabe no orçamento. */
export function upgradeTargets(
  findings: readonly Finding[],
  stats: CharacterStats,
): UpgradeTarget[] {
  const targets = new Map<UpgradeTargetId, UpgradeTarget>();

  for (const finding of findings) {
    if (finding.kind === "pool-low") {
      if ((stats.energyShield ?? 0) > (stats.life ?? 0)) {
        targets.set("energy-shield", {
          id: "energy-shield",
          ref: "+# total maximum Energy Shield",
          min: 20,
        });
      } else {
        targets.set("life", {
          id: "life",
          ref: "+# total maximum Life",
          min: 20,
        });
      }
    }

    const element =
      finding.kind === "chaos-res-low"
        ? "chaos"
        : finding.kind === "elemental-res-below-cap"
          ? finding.params.element
          : undefined;
    const missing = Number(finding.params.missing);

    if (isResistance(element) && Number.isFinite(missing) && missing > 0) {
      targets.set(element, {
        id: element,
        ref: RESISTANCE_STATS[element],
        min: Math.min(25, Math.ceil(missing)),
      });
    }
  }

  return [...targets.values()];
}

function isResistance(value: unknown): value is keyof typeof RESISTANCE_STATS {
  return typeof value === "string" && Object.hasOwn(RESISTANCE_STATS, value);
}
