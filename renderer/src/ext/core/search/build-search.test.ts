import type { SlotRecommendations } from "../build-plan/slot-priorities";
import { parseStatPriority } from "../build-plan/stat-priority";
import { buildItemSearch } from "./build-search";

const TEXTS: Record<string, string> = {
  "# to maximum Life": "# de vida máxima",
  "# to maximum Mana": "# de mana máxima",
  "#% to Fire Resistance": "#% à resistência a fogo",
  "#% to Cold Resistance": "#% à resistência a gelo",
  "#% to Lightning Resistance": "#% à resistência a raio",
  "# to Level of all Minion Skills":
    "# ao nível de todas as habilidades de lacaio",
};
const resolve = (ref: string) =>
  TEXTS[ref]
    ? {
        text: TEXTS[ref],
        others: Object.values(TEXTS).filter((t) => t !== TEXTS[ref]),
      }
    : undefined;
const slots: SlotRecommendations = {
  ring1: {
    priorities: [
      parseStatPriority(1, "+# to Level of all Minion Skills"),
      parseStatPriority(2, "Pseudo +#% total Resistance"),
      parseStatPriority(3, "+# to maximum Life"),
      parseStatPriority(3, "Algo que os dados não conhecem"),
      parseStatPriority(5, "+# to maximum Mana"),
    ],
  },
};
const goodValues = new Map([
  ["# to maximum Life", 60],
  ["#% to Fire Resistance", 25],
  ["#% to Cold Resistance", 25],
]);
const search = (level: number, maxLength = 250) =>
  buildItemSearch({ slots, level, goodValues, resolve, maxLength });
const lights = (text: string, line: string) =>
  new RegExp(text.slice(1, -1), "i").test(line);

it("acende a peça com um mod do guia e ignora o resto", () => {
  const text = search(75);
  expect(lights(text, "+1 ao nível de todas as habilidades de lacaio")).toBe(
    true,
  );
  expect(lights(text, "+80 de vida máxima")).toBe(true);
  expect(lights(text, "+20 de vida máxima")).toBe(false);
  expect(lights(text, "+30% à resistência a gelo")).toBe(true);
  expect(lights(text, "+12% à resistência a gelo")).toBe(false);
  // Quinto lugar no guia não acende nada.
  expect(lights(text, "+90 de mana máxima")).toBe(false);
});

it("pede menos valor de quem está na campanha", () => {
  expect(lights(search(43), "+45 de vida máxima")).toBe(true);
  expect(lights(search(75), "+45 de vida máxima")).toBe(false);
});

it("respeita o limite da caixa, com o mais importante primeiro", () => {
  const text = search(75, 20);
  expect(text.length).toBeLessThanOrEqual(20);
  expect(lights(text, "+1 ao nível de todas as habilidades de lacaio")).toBe(
    true,
  );
  expect(lights(text, "+80 de vida máxima")).toBe(false);
  expect(
    buildItemSearch({
      slots: {},
      level: 1,
      goodValues,
      resolve,
      maxLength: 250,
    }),
  ).toBe("");
});
