import { MAX_CHARACTER_LEVEL } from "../shared/level-range";
import type { PassiveNode, PassiveTree } from "./passive-tree";
import { planStageForLevel } from "./plan-stage";
import type { BuildPlan } from "./types";

/** Os nós que a build importada tem e o nível que ela tinha. */
export interface OwnedPassives {
  level: number;
  hashes: readonly number[];
}

export interface GuideRespec {
  /** O nível em que o guia manda trocar. */
  atLevel: number;
  /** Nós para devolver. */
  leave: PassiveNode[];
  /** Nós que entram no lugar: um por ponto devolvido, na ordem do guia. */
  take: PassiveNode[];
  /** O que pegar antes: sem eles não há caminho até os que entram. */
  first: PassiveNode[];
}

const plannedAt = (plan: BuildPlan, level: number) =>
  new Set(
    planStageForLevel(plan, level).passives.map((passive) => passive.nodeId),
  );

/** Os níveis em que algum nó sai do guia e não volta logo em seguida. */
export function respecLevels(plan: BuildPlan): number[] {
  const levels = new Set<number>();

  for (const { nodeId, levels: range } of plan.passives) {
    const next = range.max + 1;

    if (range.max < MAX_CHARACTER_LEVEL && !plannedAt(plan, next).has(nodeId)) {
      levels.add(next);
    }
  }

  return [...levels].sort((left, right) => left - right);
}

/**
 * O respec que o guia já pede no nível de agora. Uma build importada depois dele diz se foi
 * feito; a de antes não sabe o que o jogador pegou depois, então vale o que o guia escreveu.
 */
export function guideRespec(
  plan: BuildPlan,
  tree: PassiveTree,
  level: number,
  owned?: OwnedPassives,
): GuideRespec | null {
  const reached = respecLevels(plan).filter(
    (respecLevel) => respecLevel <= level,
  );
  const atLevel = reached[reached.length - 1];

  if (atLevel === undefined) {
    return null;
  }

  const upToDate = !!owned && owned.level >= atLevel;
  const swaps = upToDate ? reached : [atLevel];
  const now = plannedAt(plan, level);
  const have = new Set(owned?.hashes);
  const nodesOf = (ids: string[]) =>
    [...new Set(ids)].map(
      (id): PassiveNode =>
        // Nó de um patch mais novo que os nossos dados: o aviso vale mais que o nome.
        tree.byId.get(id) ?? {
          id,
          hash: 0,
          name: id,
          namePt: id,
          notable: false,
          free: false,
        },
    );

  const leave = nodesOf(
    plan.passives
      .filter(
        (passive) =>
          swaps.includes(passive.levels.max + 1) && !now.has(passive.nodeId),
      )
      .map((passive) => passive.nodeId),
  ).filter((node) => !upToDate || have.has(node.hash));

  if (!leave.length) {
    return null;
  }

  const take = nodesOf(
    plan.passives
      .filter(
        (passive) =>
          swaps.includes(passive.levels.min) &&
          now.has(passive.nodeId) &&
          !plannedAt(plan, passive.levels.min - 1).has(passive.nodeId),
      )
      .map((passive) => passive.nodeId),
  )
    .filter((node) => !have.has(node.hash))
    // O guia também começa aqui o resto da árvore: isso é o caminho normal, não a troca.
    .slice(0, leave.length);

  for (const node of leave) {
    have.delete(node.hash);
  }

  const planned = new Map(nodesOf([...now]).map((node) => [node.hash, node]));
  return {
    atLevel,
    leave,
    take,
    first: missingPath(
      tree,
      have,
      planned,
      new Set(take.map((node) => node.hash)),
    ),
  };
}

/** Os nós do guia que faltam entre o que o personagem tem e o primeiro dos que entram. */
function missingPath(
  tree: PassiveTree,
  have: ReadonlySet<number>,
  planned: ReadonlyMap<number, PassiveNode>,
  targets: ReadonlySet<number>,
): PassiveNode[] {
  const cameFrom = new Map<number, number | undefined>();

  for (const hash of have) {
    cameFrom.set(hash, undefined);
  }

  const queue = [...have];

  for (const current of queue) {
    for (const next of tree.links.get(current) ?? []) {
      if (cameFrom.has(next) || !planned.has(next)) {
        continue;
      }

      cameFrom.set(next, current);

      if (targets.has(next)) {
        const path: PassiveNode[] = [];

        for (let step = current; !have.has(step); step = cameFrom.get(step)!) {
          path.unshift(planned.get(step)!);
        }

        return path;
      }

      queue.push(next);
    }
  }

  return [];
}

/** Nós de mesmo nome numa linha só, os notáveis primeiro. */
export function groupNodes(
  nodes: readonly PassiveNode[],
): { node: PassiveNode; count: number }[] {
  const groups = new Map<string, { node: PassiveNode; count: number }>();

  for (const node of nodes) {
    const group = groups.get(node.name);

    if (group) {
      group.count++;
    } else {
      groups.set(node.name, { node, count: 1 });
    }
  }

  return [...groups.values()].sort(
    (left, right) => Number(right.node.notable) - Number(left.node.notable),
  );
}
