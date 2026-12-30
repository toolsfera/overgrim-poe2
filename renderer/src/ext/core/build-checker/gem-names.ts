const TIERS: Record<string, string> = { Two: "II", Three: "III", Four: "IV" };

/** Ids cujo nome no jogo é outro (`SupportGemMartialTempo` é "Rapid Attacks I"). */
let known: Readonly<Record<string, string>> = {};

export function setGemNames(names: Readonly<Record<string, string>>): void {
  known = names;
}

/**
 * Nome em inglês de uma gema pelo id interno, o único dado que o guia do jogo traz. Sem a
 * tabela carregada, monta o nome a partir do id, que acerta a maioria das habilidades.
 */
export function gemDisplayName(gemId: string): string {
  if (Object.hasOwn(known, gemId)) {
    return known[gemId];
  }

  const words = gemId
    .replace(/^(SkillGem|SupportGem)/, "")
    .replace(/WeaponSkill$/, "")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/([A-Z])([A-Z][a-z])/g, "$1 $2")
    .trim();
  // Variantes de support têm o tier por extenso no id (`BrutalityTwo` = `Brutality II`).
  return words.replace(
    / (Two|Three|Four)$/,
    (_, match: string) => ` ${TIERS[match]}`,
  );
}
