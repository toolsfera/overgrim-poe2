/**
 * Mensagens do log que o EE2 só lê em inglês. O jogo as escreve no idioma do cliente; aqui
 * ficam as que foram conferidas num log de verdade (inglês e português).
 */
const DEATH = /^(?<name>\S+) (?:has been slain|foi mort[oa])\.$/;

/** Nome de quem morreu, ou `undefined`. `text` já vem sem o ": " do começo. */
export function deathOf(text: string): string | undefined {
  return DEATH.exec(text)?.groups?.name;
}

/** "[Spirit|Espírito]" vira "Espírito". */
const plain = (text: string) => text.replace(/\[[^\]|]*\|([^\]]*)\]/g, "$1");

/** O que a missão dá, em português, e a linha em inglês dos dados da campanha. */
const BONUS: Array<[RegExp, (value: string) => string]> = [
  [/^\+(\d+) de Espírito$/i, (amount) => `+${amount} to Spirit`],
  [/^\+(\d+) de Vida máxima$/i, (amount) => `+${amount} to maximum Life`],
  [
    /^\+(\d+)% de Resistência a (?:Gelo|Frio)$/i,
    (amount) => `+${amount}% to Cold Resistance`,
  ],
  [
    /^\+(\d+)% de Resistência a Fogo$/i,
    (amount) => `+${amount}% to Fire Resistance`,
  ],
  [
    /^\+(\d+)% de Resistência a Raios?$/i,
    (amount) => `+${amount}% to Lightning Resistance`,
  ],
];

const RECEIVED = /^(?<name>\S+) recebeu (?<what>.+?)\.?$/;
const WEAPON_POINTS =
  /^(\d+) pontos? (?:passivos?|de habilidades passivas) de conjunto de armas$/i;
const PASSIVE_POINTS = /^(\d+) pontos? de habilidades passivas$/i;

export type ReceivedLine =
  | { kind: "bonus"; name: string; bonus: string }
  | { kind: "points"; name: string; points: number; weaponSet: boolean };

/** Recompensa permanente do cliente em português; em inglês o EE2 já lê. */
export function receivedOf(text: string): ReceivedLine | undefined {
  const groups = RECEIVED.exec(text)?.groups;

  if (!groups) {
    return undefined;
  }

  const { name } = groups;
  const what = plain(groups.what);
  const weapon = WEAPON_POINTS.exec(what);
  const points = weapon ?? PASSIVE_POINTS.exec(what);

  if (points) {
    return {
      kind: "points",
      name,
      points: Number(points[1]),
      weaponSet: !!weapon,
    };
  }

  for (const [pattern, english] of BONUS) {
    const match = pattern.exec(what);

    if (match) {
      return { kind: "bonus", name, bonus: english(match[1]) };
    }
  }

  return undefined;
}
