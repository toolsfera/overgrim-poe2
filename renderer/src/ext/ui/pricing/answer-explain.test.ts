import { describe, expect, it } from "vitest";
import { compareItems } from "../../core/build-checker/item-compare";
import { parseStatPriority } from "../../core/build-plan/stat-priority";
import { formatAnswerExplain } from "./answer-explain";

const guide = [
  parseStatPriority(1, "# to Level of all Minion Skills"),
  parseStatPriority(2, "#% increased Spirit"),
  parseStatPriority(3, "Allies in your Presence deal #% increased Damage"),
];

describe("formatAnswerExplain", () => {
  it("explica quando a peça já está equipada e lista prioridades cobertas", () => {
    const explain = formatAnswerExplain(
      {
        worn: true,
        wornBy: "mods",
        slotLabel: "Arma 1",
        fromGuide: true,
        rows: [
          {
            key: guide[0].template,
            rank: 1,
            label: "Nível de lacaios",
            hasCurrent: true,
            hasCandidate: true,
            current: "3",
            candidate: "3",
          },
          {
            key: guide[1].template,
            rank: 2,
            label: "Espírito",
            hasCurrent: false,
            hasCandidate: false,
            current: "—",
            candidate: "—",
          },
          {
            key: guide[2].template,
            rank: 3,
            label: "Dano de aliados",
            hasCurrent: true,
            hasCandidate: true,
            current: "74%",
            candidate: "74%",
          },
        ],
      },
      "pt",
    );
    expect(explain?.title).toBe("Como foi identificado");
    expect(explain?.body).toContain("≥80% dos mods batem");
    expect(explain?.body).toContain("#1 Nível de lacaios (3)");
    expect(explain?.body).toContain("2 de 3");
    expect(explain?.body).toContain("±15%");
  });

  it("explica o cálculo ponderado ao comparar contra peça equipada", () => {
    const comparison = compareItems(
      [
        { text: "+# to Level of all Minion Skills", value: 4 },
        { text: "Allies in your Presence deal #% increased Damage", value: 40 },
      ],
      [
        { text: "+3 to Level of all Minion Skills", value: 3 },
        { text: "Allies in your Presence deal #% increased Damage", value: 74 },
      ],
      guide,
    );
    const explain = formatAnswerExplain(
      {
        worn: false,
        slotLabel: "Arma 1",
        equippedLabel: "Arma 1: Cetro Barulhento",
        swap: comparison.verdict,
        comparison,
        fromGuide: true,
        rows: [
          {
            key: guide[0].template,
            rank: 1,
            label: "Nível de lacaios",
            hasCurrent: true,
            hasCandidate: true,
            current: "3",
            candidate: "4",
          },
          {
            key: guide[1].template,
            rank: 2,
            label: "Espírito",
            hasCurrent: false,
            hasCandidate: false,
            current: "—",
            candidate: "—",
          },
          {
            key: guide[2].template,
            rank: 3,
            label: "Dano de aliados",
            hasCurrent: true,
            hasCandidate: true,
            current: "74%",
            candidate: "40%",
          },
        ],
      },
      "pt",
    );
    expect(explain?.title).toBe("Cálculo da decisão");
    expect(explain?.body).toContain("Arma 1: Cetro Barulhento");
    expect(explain?.body).toContain("#1 Nível de lacaios (peso 3): 4 vs 3");
    expect(explain?.body).toContain("Saldo:");
    expect(explain?.body).toContain("±15%");
  });

  it("explica avaliação só de encaixe sem comparação de slot", () => {
    const explain = formatAnswerExplain(
      {
        fitUseful: 2,
        fitTotal: 4,
        guideName: "Minion Witch",
      },
      "pt",
    );
    expect(explain?.title).toBe("Como foi avaliado");
    expect(explain?.body).toContain("2 de 4 mods");
    expect(explain?.body).toContain("Minion Witch");
  });
});
