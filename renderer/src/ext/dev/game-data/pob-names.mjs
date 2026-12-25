// @ts-check
/**
 * O Path of Building às vezes troca o nome das coisas sem o jogo mudar. O app instalado só conhece os
 * nomes daqui: traduzir na geração deixa os dados novos servirem também para quem não atualizou o app.
 */

/** @type {Record<string, { type: string, subType?: string }>} */
const RENAMED_TYPES = {
  // Desde a 1.0.1 cada escudo tem o seu tipo, e o bordão saiu de dentro do cajado.
  "Buckler": { type: "Shield" },
  "Targe": { type: "Shield" },
  "Crest Shield": { type: "Shield" },
  "Tower Shield": { type: "Shield" },
  "Quarterstaff": { type: "Staff", subType: "Warstaff" },
};

/** Tipo e subtipo da base como o app os conhece. */
export function baseTypeOf(
  /** @type {{ type: string, subType?: string }} */ base,
) {
  const { type, subType } = base;
  return { subType, ...(RENAMED_TYPES[type] ?? { type }) };
}

/** Peças que juntas são o encaixe genérico `shield`. */
const SHIELDS = ["targe", "buckler", "crest shield", "tower shield"];

/**
 * Os encaixes de uma runa com os nomes que o app conhece: `shield` vira os escudos que a runa ainda não
 * lista um por um.
 * @template T
 * @param {Record<string, T>} bySlot
 * @returns {[string, T][]}
 */
export function augmentSlotsOf(bySlot) {
  return Object.entries(bySlot).flatMap(([slot, effect]) =>
    slot === "shield"
      ? SHIELDS.filter((name) => !(name in bySlot)).map(
          (name) => /** @type {[string, T]} */ ([name, effect]),
        )
      : [/** @type {[string, T]} */ ([slot, effect])],
  );
}
