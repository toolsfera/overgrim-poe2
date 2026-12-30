import type { CurrentCharacter } from "@ipc/ext/current-character";
import type { CharacterSnapshot } from "./types";

/** Diferença de nível a partir da qual a build escolhida é tratada como desatualizada. */
export const LEVEL_GAP_WARN = 2;

/**
 * A build escolhida (PoB ou código colado) bate com o personagem que o log diz estar
 * em jogo? `other-class`: classe diferente, quase certamente outro personagem.
 * `level-gap`: mesma classe, mas nível distante (arquivo antigo, ou um plano à frente).
 */
export type LiveMismatch =
  | {
      kind: "other-class";
      live: CurrentCharacter;
      buildClass: string;
      buildLevel: number;
    }
  | { kind: "level-gap"; live: CurrentCharacter; buildLevel: number };

export function compareWithLive(
  build: Pick<CharacterSnapshot, "level" | "className" | "ascendancy">,
  live: CurrentCharacter | null,
): LiveMismatch | null {
  if (!live) {
    return null;
  }

  const buildClasses = [build.className, build.ascendancy]
    .filter((name): name is string => Boolean(name))
    .map((name) => name.toLowerCase());

  // O log escreve a classe base ou, depois de ascender, a ascendência.
  if (
    buildClasses.length &&
    !buildClasses.includes(live.className.toLowerCase())
  ) {
    return {
      kind: "other-class",
      live,
      buildClass: build.ascendancy || build.className || "",
      buildLevel: build.level,
    };
  }

  if (Math.abs(live.level - build.level) >= LEVEL_GAP_WARN) {
    return { kind: "level-gap", live, buildLevel: build.level };
  }

  return null;
}

/** De que classe é cada ascendência, como o log escreve. */
const BASE_CLASS: Readonly<Record<string, string>> = {
  "Deadeye": "Ranger",
  "Pathfinder": "Ranger",
  "Amazon": "Huntress",
  "Spirit Walker": "Huntress",
  "Ritualist": "Huntress",
  "Master at Arms": "Duelist",
  "Knight": "Duelist",
  "Assassin": "Shadow",
  "Infiltrator": "Shadow",
  "Titan": "Warrior",
  "Warbringer": "Warrior",
  "Smith of Kitava": "Warrior",
  "Tactician": "Mercenary",
  "Witchhunter": "Mercenary",
  "Gemling Legionnaire": "Mercenary",
  "Oracle": "Druid",
  "Shaman": "Druid",
  "Infernalist": "Witch",
  "Blood Mage": "Witch",
  "Lich": "Witch",
  "Abyssal Lich": "Witch",
  "Stormweaver": "Sorceress",
  "Chronomancer": "Sorceress",
  "Disciple of Varashta": "Sorceress",
  "Martial Artist": "Monk",
  "Invoker": "Monk",
  "Acolyte of Chayula": "Monk",
};

/** A classe de quem o log chama pela classe ou pela ascendência; nada para um nome novo. */
export const baseClassOf = (name: string): string | undefined =>
  BASE_CLASS[name] ?? Object.values(BASE_CLASS).find((base) => base === name);

/**
 * O guia (`Witch3`) é da classe de quem está em jogo? Só diz que não quando conhece as duas:
 * uma ascendência nova não pode calar os avisos.
 */
export function guideFitsLive(
  ascendancyId: string | undefined,
  live: Pick<CurrentCharacter, "className"> | null,
): boolean {
  const guideClass = /^[A-Za-z]+/.exec(ascendancyId ?? "")?.[0];

  if (!guideClass || !live) {
    return true;
  }

  const liveClass = baseClassOf(live.className);
  return !liveClass || liveClass === guideClass;
}
