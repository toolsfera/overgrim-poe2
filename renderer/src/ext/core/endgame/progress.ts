import type { EndgameObjective } from "./endgame";

/** `seen`: o log mostra que o personagem chegou lá, mas não que terminou. */
export type ObjectiveState = "done" | "seen" | "open";

export interface EndgameMarks {
  /** Objetivos e chefes (`boss:<id>`) que a pessoa marcou. */
  done: string[];
  /** Áreas do fim de jogo em que o personagem já entrou, em minúsculas. */
  visited: string[];
}

export const bossMark = (id: string) => `boss:${id}`;

export function objectiveState(
  objective: Pick<EndgameObjective, "id" | "seen" | "boss" | "group">,
  marks: EndgameMarks,
): ObjectiveState {
  if (marks.done.includes(objective.id)) {
    return "done";
  }

  // Vencer o chefe do caminho principal é o próprio objetivo.
  if (
    objective.group === "path" &&
    objective.boss &&
    marks.done.includes(bossMark(objective.boss))
  ) {
    return "done";
  }

  return hasVisited(objective.seen, marks) ? "seen" : "open";
}

/** Os mapas têm variações por bioma: `mapprecursortowerdesert` também é uma torre. */
export function hasVisited(
  areas: readonly string[],
  marks: Pick<EndgameMarks, "visited">,
): boolean {
  return areas.some((area) =>
    marks.visited.some((text) => text.startsWith(area)),
  );
}

const ENDGAME_AREA = /^(map|conquerors_|abyss_|breachdomain|chayula|g_endgame)/;

/** Só interessam as áreas que algum objetivo ou chefe acompanha. */
export function isEndgameArea(zone: string): boolean {
  return ENDGAME_AREA.test(zone.toLowerCase());
}
