import type { BuildPlan } from "../build-plan/types";
import type { PassiveNode, PassiveTree } from "../build-plan/passive-tree";

export const ASCENDANCY_POINTS = 8;
const isAscendancy = (id: string) => id.startsWith("Ascendancy");

export interface AscendancyReport {
  /** Pontos gastos na build. */
  used: number;
  missing: number;
  /** Notáveis que a build já tem. */
  taken: PassiveNode[];
  /** Notáveis do guia que a build não tem, na ordem dele. */
  guideMissing: PassiveNode[];
}

/** Quantos pontos de ascendência a build gastou e o que o guia ainda pede. */
export function ascendancyReport(
  tree: PassiveTree,
  passives: readonly number[],
  plan?: Pick<BuildPlan, "passives"> | null,
): AscendancyReport {
  const has = new Set(passives);
  const mine = [...tree.byId]
    .filter(([id, node]) => isAscendancy(id) && has.has(node.hash))
    .map(([, node]) => node);
  const used = mine.filter((node) => !node.free).length;
  const wanted = new Map<number, PassiveNode>();

  for (const { nodeId } of plan?.passives ?? []) {
    const node = isAscendancy(nodeId) && tree.byId.get(nodeId);

    if (node && node.notable && !has.has(node.hash)) {
      wanted.set(node.hash, node);
    }
  }

  return {
    used,
    missing: Math.max(0, ASCENDANCY_POINTS - used),
    taken: mine.filter((node) => node.notable),
    guideMissing: [...wanted.values()],
  };
}
