import type { JsonReadError } from "../shared/json-reader";
import type { LevelRange } from "../shared/level-range";

/**
 * Guia de build no formato `.build.json` que o próprio PoE2 lê.
 *
 * Os campos `*Text` guardam o texto original com a marcação do jogo
 * (`<rgb(r, g, b)>{...}`, `<b>{...}`); use `parseMarkup` para exibir ou extrair texto puro.
 */
export interface BuildPlan {
  name: string;
  author?: string;
  link?: string;
  descriptionText?: string;
  /** Id interno da ascendência, ex.: `Witch3`. */
  ascendancyId?: string;
  /** Na ordem de alocação do guia. */
  passives: PlannedPassive[];
  gems: PlannedGem[];
  slots: PlannedSlot[];
}

export interface PlannedPassive {
  /** Id interno do nó, ex.: `spells18`, `AscendancyWitch3Notable5`. */
  nodeId: string;
  levels: LevelRange;
  noteText?: string;
}

export interface PlannedGem {
  /** Nome da gema sem o caminho, ex.: `SkillGemVolcano`. Use para comparar gemas. */
  gemId: string;
  /** Caminho original, ex.: `Metadata/Items/Gems/SkillGemVolcano`. */
  metadataPath: string;
  levels: LevelRange;
  supports: PlannedSupport[];
}

export interface PlannedSupport {
  gemId: string;
  metadataPath: string;
  levels: LevelRange;
}

export interface PlannedSlot {
  /** Ex.: `Helm1`, `Weapon2` (troca de arma), `Flask1`, `Trinket1` (charms). */
  inventoryId: string;
  /** Posição dentro do inventário: diferencia frascos (0 = vida, 1 = mana) e charms. */
  x: number;
  y: number;
  uniqueName?: string;
  levels: LevelRange;
  noteText?: string;
}

export type BuildPlanError = JsonReadError;
