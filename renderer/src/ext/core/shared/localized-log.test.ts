import { deathOf, receivedOf } from "./localized-log";

it("lê a morte em inglês e em português", () => {
  expect(deathOf("Fulana has been slain.")).toBe("Fulana");
  expect(deathOf("Fulana foi morto.")).toBe("Fulana");
  expect(deathOf("Fulana: ele foi morto.")).toBeUndefined();
});

it("lê as recompensas em português como as linhas em inglês dos dados", () => {
  const bonus = (text: string) => receivedOf(`Fulana recebeu ${text}.`);
  expect(bonus("+30 de [Spirit|Espírito]")).toEqual({
    kind: "bonus",
    name: "Fulana",
    bonus: "+30 to Spirit",
  });
  expect(bonus("+20 de Vida máxima")).toMatchObject({
    bonus: "+20 to maximum Life",
  });
  expect(bonus("+10% de Resistência a Gelo")).toMatchObject({
    bonus: "+10% to Cold Resistance",
  });

  for (const text of [
    "2 pontos de habilidades passivas de conjunto de armas",
    "2 Pontos Passivos de Conjunto de Armas",
  ]) {
    expect(bonus(text)).toMatchObject({ points: 2, weaponSet: true });
  }

  expect(bonus("2 pontos de habilidades passivas")).toMatchObject({
    points: 2,
    weaponSet: false,
  });
  expect(bonus("um abraço")).toBeUndefined();
});
