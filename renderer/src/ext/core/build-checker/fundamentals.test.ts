import { describe, expect, it } from "vitest";
import { readFixture, readPublicFile } from "../../test-support/fixtures";
import { parsePobXml } from "../pob/parse-pob-xml";
import { checkFundamentals, type Finding } from "./fundamentals";
import { chaosTargetAt, curveAt, parseFundamentalsRules } from "./rules";
import type { CharacterSnapshot } from "./types";

const rules = parseFundamentalsRules(
  readPublicFile("ext-data/build-checker/rules.json"),
)._unsafeUnwrap();

const kinds = (findings: Finding[]) => findings.map((finding) => finding.kind);

describe("rules.json empacotado", () => {
  it("é válido e interpola", () => {
    expect(curveAt(rules.pool, 5)).toBeUndefined();
    expect(curveAt(rules.pool, 15)).toBe(250);
    expect(curveAt(rules.pool, 100)).toBe(4000);
    expect(chaosTargetAt(rules, 79)).toBe(0);
    expect(chaosTargetAt(rules, 80)).toBe(20);
  });

  it("recusa níveis fora de ordem", () => {
    const bad = JSON.parse(readPublicFile("ext-data/build-checker/rules.json"));
    bad.pool.points.reverse();
    expect(
      parseFundamentalsRules(JSON.stringify(bad))._unsafeUnwrapErr(),
    ).toEqual({
      kind: "invalid-field",
      path: "$.pool.points",
      expected: "levels in ascending order",
    });
  });
});

describe("checkFundamentals", () => {
  it("personagem do fixture sintético", () => {
    const character = parsePobXml(
      readFixture("pob/synthetic-witch-lvl68.xml"),
    )._unsafeUnwrap();
    const findings = checkFundamentals(character, rules);

    expect(kinds(findings)).toEqual([
      // prioridade 3: slots vazios
      "slot-empty", // weapon1
      "slot-empty", // gloves
      "slot-empty", // amulet
      "slot-empty", // ring1
      "slot-empty", // ring2
      "slot-empty", // belt
      // prioridade 2
      "elemental-res-below-cap", // cold 61
      "pool-low", // 2070 < 2360
      "skill-gem-low", // Volcano 11 < 16
      "skill-gem-low", // Unearth 14 < 16
      "leveling-item", // botas nível 22
      // prioridade 1
      "chaos-res-low",
      "skill-without-supports", // Unearth
      "spirit-unused", // 45
    ]);
    expect(
      findings.find((finding) => finding.kind === "elemental-res-below-cap")
        ?.params,
    ).toEqual({
      element: "cold",
      value: 61,
      cap: 75,
      missing: 14,
    });
    expect(
      findings.find((finding) => finding.kind === "pool-low")?.params,
    ).toMatchObject({
      pool: 2070,
      expected: 2360,
    });
  });

  it("sem stats informados não acusa resistência nem pool", () => {
    const empty: CharacterSnapshot = {
      level: 70,
      stats: {},
      skills: [],
      items: [],
    };
    expect(
      kinds(checkFundamentals(empty, rules)).every(
        (kind) => kind === "slot-empty",
      ),
    ).toBe(true);
  });

  it("personagem redondo não tem achados", () => {
    const fine: CharacterSnapshot = {
      level: 50,
      stats: {
        life: 1500,
        fireResist: 75,
        coldResist: 75,
        lightningResist: 75,
        chaosResist: 0,
        spiritUnreserved: 0,
      },
      skills: [
        {
          enabled: true,
          gems: [
            {
              gemId: "A",
              name: "A",
              level: 13,
              quality: 0,
              isSupport: false,
              enabled: true,
            },
            {
              gemId: "S",
              name: "S",
              level: 1,
              quality: 0,
              isSupport: true,
              enabled: true,
            },
          ],
        },
      ],
      items: (
        [
          "weapon1",
          "helmet",
          "body",
          "gloves",
          "boots",
          "amulet",
          "ring1",
          "ring2",
          "belt",
        ] as const
      ).map((slot) => ({ slot, rarity: "rare" as const, requiredLevel: 45 })),
    };
    expect(checkFundamentals(fine, rules)).toEqual([]);
  });

  it("resistência muito abaixo do cap tem prioridade máxima", () => {
    const snapshot: CharacterSnapshot = {
      level: 40,
      stats: { fireResist: 30 },
      skills: [],
      items: [],
    };
    const res = checkFundamentals(snapshot, rules).find(
      (fundamental) => fundamental.area === "resistances",
    );
    expect(res?.priority).toBe(3);
  });
});
