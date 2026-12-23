/** Faixa de nível do personagem, inclusiva nas duas pontas. */
export interface LevelRange {
  min: number;
  max: number;
}

export const MAX_CHARACTER_LEVEL = 100;

export function isLevelInRange(level: number, range: LevelRange): boolean {
  return level >= range.min && level <= range.max;
}
