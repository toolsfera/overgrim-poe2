export interface HudRect {
  id: number;
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface WalletPlacement {
  clusterId: number;
  depth: number;
  total: number;
  offsetY: number;
  scale: number;
  isBehind: boolean;
  stepDir: "up" | "down";
}

export const WALLET_STEP_PX = 30;
export const WALLET_SCALE_STEP = 0.025;
const MAX_VISUAL_DEPTH = 4;
const OVERLAP_TOLERANCE_PX = 4;

function overlaps(left: HudRect, right: HudRect): boolean {
  return (
    left.left < right.right - OVERLAP_TOLERANCE_PX &&
    left.right > right.left + OVERLAP_TOLERANCE_PX &&
    left.top < right.bottom - OVERLAP_TOLERANCE_PX &&
    left.bottom > right.top + OVERLAP_TOLERANCE_PX
  );
}

/**
 * Calcula o empilhamento "wallet" para widgets HUD fixos que se sobrepõem.
 * O widget mais recente em `activeOrder` fica à frente (`depth = 0`) e os demais
 * recuam deslocados na vertical com leve redução de escala para continuarem clicáveis.
 */
export function computeHudWallet(
  rects: readonly HudRect[],
  activeOrder: readonly number[],
  screenHeight = 1080,
): Map<number, WalletPlacement> {
  const result = new Map<number, WalletPlacement>();

  if (rects.length < 2) {
    return result;
  }

  const visited = new Set<number>();
  const rankOf = new Map<number, number>();
  activeOrder.forEach((id, idx) => {
    if (!rankOf.has(id)) {
      rankOf.set(id, idx);
    }
  });
  const entryIndex = new Map<number, number>();
  rects.forEach((rect, idx) => entryIndex.set(rect.id, idx));

  for (const seed of rects) {
    if (visited.has(seed.id)) {
      continue;
    }

    const cluster: HudRect[] = [];
    const stack: HudRect[] = [seed];
    visited.add(seed.id);

    while (stack.length) {
      const current = stack.pop()!;
      cluster.push(current);

      for (const candidate of rects) {
        if (!visited.has(candidate.id) && overlaps(current, candidate)) {
          visited.add(candidate.id);
          stack.push(candidate);
        }
      }
    }

    if (cluster.length < 2) {
      continue;
    }

    cluster.sort((left, right) => {
      const leftRank = rankOf.get(left.id) ?? Number.MAX_SAFE_INTEGER;
      const rightRank = rankOf.get(right.id) ?? Number.MAX_SAFE_INTEGER;

      if (leftRank !== rightRank) {
        return leftRank - rightRank;
      }

      return (entryIndex.get(left.id) ?? 0) - (entryIndex.get(right.id) ?? 0);
    });

    const clusterId = cluster[0].id;
    const maxDepth = Math.min(cluster.length - 1, MAX_VISUAL_DEPTH);
    const minTop = Math.min(...cluster.map((rect) => rect.top));
    const maxBottom = Math.max(...cluster.map((rect) => rect.bottom));
    const needed = maxDepth * WALLET_STEP_PX + 8;
    const stepDir: "up" | "down" =
      minTop >= needed
        ? "up"
        : screenHeight - maxBottom >= needed
          ? "down"
          : "down";

    cluster.forEach((rect, depth) => {
      const visualDepth = Math.min(depth, MAX_VISUAL_DEPTH);
      const offsetY =
        depth === 0
          ? 0
          : (stepDir === "up" ? -1 : 1) * visualDepth * WALLET_STEP_PX;
      const scale =
        depth === 0 ? 1 : Math.max(0.9, 1 - visualDepth * WALLET_SCALE_STEP);
      result.set(rect.id, {
        clusterId,
        depth,
        total: cluster.length,
        offsetY,
        scale,
        isBehind: depth > 0,
        stepDir,
      });
    });
  }

  return result;
}
