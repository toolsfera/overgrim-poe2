import type { Castle } from "./public-market";

export interface CastleNode {
  castle: Castle;
  x: number;
  y: number;
  /** Cresce com os comandantes, em escala de log: um castelo com 15 mil não engole o mapa. */
  size: number;
}

export interface CastleMap {
  width: number;
  height: number;
  nodes: CastleNode[];
  /** Vizinhos, cada par uma vez. */
  edges: Array<{ a: CastleNode; b: CastleNode }>;
}

/** Folga em volta dos castelos da borda, na mesma unidade da grade do jogo. */
const MARGIN = 1;
const MIN_SIZE = 0.32;
const MAX_SIZE = 0.62;

/** Põe os castelos no plano pela posição que o jogo publica; sem posição, ficam só na lista. */
export function castleMap(castles: readonly Castle[]): CastleMap {
  const placed = castles.filter(
    (castle) =>
      Number.isFinite(castle.block_x) && Number.isFinite(castle.block_y),
  );

  if (!placed.length) {
    return { width: 0, height: 0, nodes: [], edges: [] };
  }

  const list = placed.map((castle) => castle.block_x);
  const rows = placed.map((entry) => entry.block_y);
  const left = Math.min(...list) - MARGIN;
  const top = Math.min(...rows) - MARGIN;
  const most = Math.log1p(
    Math.max(...placed.map((entry) => entry.commanders || 0)),
  );
  const nodes = placed.map((castle) => ({
    castle,
    x: castle.block_x - left,
    y: castle.block_y - top,
    size:
      MIN_SIZE +
      (most ? Math.log1p(castle.commanders || 0) / most : 0) *
        (MAX_SIZE - MIN_SIZE),
  }));
  const byIndex = new Map(nodes.map((node) => [node.castle.index, node]));
  const seen = new Set<string>();
  const edges: CastleMap["edges"] = [];

  for (const node of nodes) {
    for (const id of node.castle.adjacent_castle_indices) {
      const right = byIndex.get(id);

      if (!right || right === node) {
        continue;
      }

      const key = [node.castle.index, id]
        .sort((left, second) => left - second)
        .join("-");

      if (seen.has(key)) {
        continue;
      }

      seen.add(key);
      edges.push({ a: node, b: right });
    }
  }

  return {
    width: Math.max(...list) - left + MARGIN,
    height: Math.max(...rows) - top + MARGIN,
    nodes,
    edges,
  };
}

/** Quantos castelos cada facção tem, da maior para a menor. */
export function factionCounts(
  castles: readonly Castle[],
): Array<{ faction: string; count: number }> {
  const counts = new Map<string, number>();

  for (const { faction } of castles) {
    counts.set(faction, (counts.get(faction) ?? 0) + 1);
  }

  return [...counts]
    .map(([faction, count]) => ({ faction, count }))
    .sort(
      (left, right) =>
        right.count - left.count || left.faction.localeCompare(right.faction),
    );
}
