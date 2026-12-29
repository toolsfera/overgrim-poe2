import type { SwapLevel } from "./item-answer";
import type { ItemPotential } from "./potential";

/**
 * Gastar mais um orbe nesta peça?
 * - `equip`: já passa a peça em uso e não há onde melhorar;
 * - `equip-more`: já passa, e o espaço livre é aposta;
 * - `go`: ainda não passa, mas pode, com boa parte dos mods ajudando;
 * - `risky`: pode passar, com poucos mods ajudando;
 * - `short`: nem com os melhores mods passaria;
 * - `full`: sem espaço livre e não passa;
 * - `worn-full`: já é a peça em uso e não tem afixo útil fácil (evita dizer "não passa a sua peça").
 */
export type OrbAdvice =
  "equip" | "equip-more" | "go" | "risky" | "short" | "full" | "worn-full";

export function orbAdvice(
  swap: SwapLevel | undefined,
  potential: ItemPotential | undefined,
  /** O guia usa outro tipo de peça no lugar: o orbe gasto aqui não segue com a build. */
  offGuide = false,
  /** É a própria peça que o personagem já usa. */
  worn = false,
): OrbAdvice {
  if (worn) {
    if (!potential || potential.level === "low") {
      return "worn-full";
    }

    return potential.level === "high" && !offGuide ? "go" : "risky";
  }

  const wins = swap === "better" || swap === "empty";

  if (wins) {
    return potential && potential.level !== "low" ? "equip-more" : "equip";
  }

  if (!potential) {
    return "full";
  }

  if (potential.level === "low") {
    return "short";
  }

  return potential.level === "high" && !offGuide ? "go" : "risky";
}
