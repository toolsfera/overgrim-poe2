import { STAT_BY_REF_V2 } from "@/assets/data";
import {
  pseudoKind,
  type PseudoKind,
} from "../../core/build-plan/slot-priorities";
import type { StatPriority } from "../../core/build-plan/stat-priority";

/** As somas do Maxroll viram os pseudos do trade, que já somam as variantes do stat. */
const PSEUDO_ID: Record<PseudoKind, string> = {
  res: "pseudo.pseudo_total_resistance",
  elemental_res: "pseudo.pseudo_total_elemental_resistance",
  attributes: "pseudo.pseudo_total_attributes",
  life: "pseudo.pseudo_total_life",
  energy_shield: "pseudo.pseudo_total_energy_shield",
  mana: "pseudo.pseudo_total_mana",
};

/**
 * Id no trade de um stat do guia. Pseudo pelo tipo da soma; o resto pela ref em inglês
 * dos dados do EE2 (com e sem o "+" do começo). Undefined se o stat não for achado.
 */
export function priorityTradeId(priority: StatPriority): string | undefined {
  const pseudo = pseudoKind(priority);

  if (pseudo) {
    return PSEUDO_ID[pseudo];
  }

  return statTradeId(priority.template);
}

/** Id no trade (explícito, senão o primeiro tipo) de uma ref em inglês. */
export function statTradeId(template: string): string | undefined {
  for (const ref of [template, `+${template}`]) {
    const entry = STAT_BY_REF_V2(ref);

    if (!entry) {
      continue;
    }

    const stats = "stats" in entry ? entry.stats : [entry];
    const stat = stats.find((stat) => stat.ref === ref) ?? stats[0];
    const ids = stat?.trade.ids;
    const id =
      ids?.explicit?.[0] ??
      ids?.pseudo?.[0] ??
      Object.values(ids ?? {})[0]?.[0];

    if (id) {
      return id;
    }
  }

  return undefined;
}
