import { itemDecision } from "./item-decision";

const action = (input: Parameters<typeof itemDecision>[0]) =>
  itemDecision(input)?.action;

it("junta as três respostas em uma, com o motivo", () => {
  // O cetro do print: empata com a peça, não cabe mais orbe e vale pouco.
  expect(
    itemDecision({
      answer: "even",
      swap: "even",
      orb: "full",
      destination: "disenchant",
    }),
  ).toEqual({ action: "disenchant", reason: "even", cheap: true, tone: "no" });
});

it("o que é melhor para usar vem antes de vender e de craftar", () => {
  expect(
    action({ answer: "swap", swap: "better", orb: "go", destination: "trade" }),
  ).toBe("equip");
  expect(
    action({ answer: "work", swap: "worse", orb: "go", destination: "trade" }),
  ).toBe("trade");
  expect(
    action({
      answer: "work",
      swap: "worse",
      orb: "go",
      destination: "disenchant",
    }),
  ).toBe("craft");
  expect(
    action({
      answer: "work",
      swap: "worse",
      orb: "risky",
      destination: "check-price",
    }),
  ).toBe("check-price");
});

it("sem comparação não manda descartar o que serve à build", () => {
  expect(action({ answer: "good_fit", destination: "disenchant" })).toBe(
    "keep",
  );
  expect(action({ destination: "gold" })).toBe("gold");
  expect(action({ answer: "even", swap: "even" })).toBe("stay");
  expect(itemDecision({})).toBeUndefined();
});

it("a peça que já está no personagem não vai para a venda nem para o lixo", () => {
  const worn = { answer: "even", swap: "even", worn: true } as const;
  expect(itemDecision({ ...worn, destination: "salvage" })).toMatchObject({
    action: "stay",
    reason: "worn",
  });
  expect(action({ ...worn, orb: "go", destination: "trade" })).toBe("craft");
});

it("sem build carregada, não diz que os mods servem a ela", () => {
  const keep = { answer: "keep" } as const;
  expect(itemDecision(keep)?.reason).toBe("maybe-sells");
  expect(itemDecision({ ...keep, hasBuild: true })?.reason).toBe("build");
});
