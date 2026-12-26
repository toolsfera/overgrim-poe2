import type { TierGrade } from "./tier-grade";

/** Um grupo de mods da janela de qualidade: `useful`, `base`, `maybe`, `useless` ou `all`. */
export interface ModGroup<Row> {
  id: string;
  title: string;
  rows: Row[];
}

/**
 * O que o modo compacto mostra. O que serve à build fica sempre. O que só "pode ajudar" sai quando
 * o tier é fraco. Sem build (`all`) ficam os tiers bons; numa peça sem tier conhecido, como um
 * único, ficam todos.
 */
export function relevantMods<Row>(
  groups: ReadonlyArray<ModGroup<Row>>,
  gradeOf: (row: Row) => TierGrade | undefined,
): { groups: ModGroup<Row>[]; hidden: number } {
  const keep = (group: ModGroup<Row>) => (row: Row) => {
    switch (group.id) {
      case "useless":
        return false;
      case "maybe":
        return gradeOf(row) !== "weak";
      case "all":
        return isStrong(gradeOf(row)) || !group.rows.some(gradeOf);
      default:
        return true;
    }
  };
  const shown = groups
    .map((group) => ({ ...group, rows: group.rows.filter(keep(group)) }))
    .filter((group) => group.rows.length);
  return { groups: shown, hidden: count(groups) - count(shown) };
}

const isStrong = (grade: TierGrade | undefined) =>
  grade === "good" || grade === "top";

const count = (groups: ReadonlyArray<ModGroup<unknown>>) =>
  groups.reduce((sum, group) => sum + group.rows.length, 0);
