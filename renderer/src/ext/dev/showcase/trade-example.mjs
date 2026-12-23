// @ts-check
/**
 * Respostas de EXEMPLO da API de trade para a vitrine. Não são ofertas reais: a API
 * oficial recusa chamadas automáticas vindas de servidor, e a vitrine só mostra como a
 * lista do EE2 fica preenchida. Contas e preços são inventados e marcados como exemplo.
 */
const ICON =
  "https://web.poecdn.com/gen/image/WzI1LDE0LHsiZiI6IjJESXRlbXMvQXJtb3Vycy9Cb290cy9CYXNldHlwZXMvQm9vdHNJbnQwMiIsInciOjIsImgiOjIsInNjYWxlIjoxLCJyZWFsbSI6InBvZTIifV0/8a97a69384/BootsInt02.png";

/** [preço em exalted, movimento, vida, resist. elementais, horas desde a listagem] */
const OFFERS = [
  [38, 30, 118, 33, 2],
  [45, 30, 124, 35, 5],
  [50, 30, 112, 31, 1],
  [55, 25, 129, 35, 20],
  [60, 30, 121, 34, 9],
  [65, 30, 126, 32, 30],
  [70, 30, 130, 35, 3],
  [80, 30, 127, 35, 48],
  [90, 30, 130, 35, 12],
  [120, 30, 130, 35, 70],
];

export const SEARCH_ID = "exemplo";
const ids = OFFERS.map((_, i) => `exemplo-${i + 1}`);

export function searchResponse() {
  return { id: SEARCH_ID, complexity: 6, result: ids, total: 37 };
}

export function fetchResponse(requested, now = Date.now()) {
  return {
    result: requested
      .filter((id) => ids.includes(id))
      .map((id) => {
        const n = ids.indexOf(id);
        const [price, ms, life, res, hours] = OFFERS[n];
        return {
          id,
          listing: {
            indexed: new Date(now - hours * 3600_000).toISOString(),
            account: {
              name: `exemplo_${n + 1}`,
              lastCharacterName: `Exemplo${n + 1}`,
              online: { league: "Conquerors of Wraeclast" },
            },
            price: { type: "~price", amount: price, currency: "exalted" },
          },
          item: {
            w: 2,
            h: 2,
            icon: ICON,
            name: "Exemplo",
            typeLine: "Bound Sandals",
            baseType: "Bound Sandals",
            rarity: "Rare",
            frameType: 2,
            ilvl: 78 + (n % 4),
            identified: true,
            explicitMods: [
              `${ms}% increased Movement Speed`,
              `+${life} to maximum Life`,
              `+${res}% to all Elemental Resistances`,
            ],
          },
        };
      }),
  };
}

export function leaguesResponse(names) {
  return {
    result: names.map((name) => ({ id: name, realm: "poe2", text: name })),
  };
}
