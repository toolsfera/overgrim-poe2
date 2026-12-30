import type { Gem } from "./gems";

const OPERATORS = new Set(["AND", "OR", "NOT"]);

/**
 * Avalia uma expressão de tipos em notação pós-fixa, como o PoB
 * (calcLib.doesTypeExpressionMatch em src/Modules/CalcTools.lua): cada tipo empilha se a
 * habilidade o tem; AND, OR e NOT combinam o topo da pilha; basta um valor verdadeiro no fim.
 */
export function typeExpressionMatches(
  expression: readonly string[],
  types: ReadonlySet<string>,
  minionTypes?: ReadonlySet<string>,
): boolean {
  const stack: boolean[] = [];

  for (const token of expression) {
    if (token === "OR" || token === "AND") {
      const other = stack.pop() ?? false;
      const top = stack.pop() ?? false;
      stack.push(token === "OR" ? top || other : top && other);
    } else if (token === "NOT") {
      stack.push(!(stack.pop() ?? false));
    } else if (!OPERATORS.has(token)) {
      stack.push(types.has(token) || (minionTypes?.has(token) ?? false));
    }
  }

  return stack.some(Boolean);
}

/**
 * O suporte serve na habilidade? Mesma regra do PoB
 * (calcLib.canGrantedEffectSupportActiveSkill), só com os tipos da própria gema: não conta tipos
 * que outros suportes acrescentam nem casos de itens.
 */
export function canSupport(support: Gem, skill: Gem): boolean {
  if (!support.support || skill.support || skill.cannotBeSupported) {
    return false;
  }

  const types = new Set(skill.skillTypes);

  if (support.exclude.length && typeExpressionMatches(support.exclude, types)) {
    return false;
  }

  if (!support.require.length) {
    return true;
  }

  const minion = support.ignoreMinionTypes
    ? undefined
    : new Set(skill.minionTypes);
  return typeExpressionMatches(support.require, types, minion);
}

/** Suportes da lista que servem na habilidade, na ordem da lista. */
export function supportsFor(skill: Gem, gems: readonly Gem[]): Gem[] {
  return gems.filter((gem) => canSupport(gem, skill));
}
