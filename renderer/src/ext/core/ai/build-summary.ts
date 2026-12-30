import type { CharacterSnapshot } from "../build-checker/types";

const MAX_SKILLS = 6;

/**
 * Resumo curto da build para perguntas que não são sobre itens (campanha): classe,
 * nível, totais e as habilidades ativas, sem a lista de itens que pesa no prompt.
 */
export function buildSummary(character: CharacterSnapshot) {
  return {
    level: character.level,
    className: character.className,
    ascendancy: character.ascendancy,
    stats: character.stats,
    activeSkills: character.skills
      .filter((skill) => skill.enabled)
      .flatMap((skill) => {
        const main = skill.gems.find((gem) => gem.enabled && !gem.isSupport);

        if (!main) {
          return [];
        }

        const supports = skill.gems
          .filter((gem) => gem.enabled && gem.isSupport)
          .map((gem) => gem.name);
        return [{ name: main.name, level: main.level, supports }];
      })
      .slice(0, MAX_SKILLS),
  };
}
