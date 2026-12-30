import type { Result } from "neverthrow";
import {
  asObject,
  FieldError,
  optionalArray,
  readJson,
  requiredNumber,
  requiredString,
  type JsonReadError,
} from "../shared/json-reader";

/** Limiares das regras de fundamentos (public/ext-data/build-checker/rules.json). */
export interface FundamentalsRules {
  patch: string;
  resistances: {
    elementalCap: number;
    /** Em degraus: vale o último `fromLevel` ≤ nível do personagem. */
    chaosTargets: Array<{ fromLevel: number; minimum: number }>;
  };
  /** Vida + ES mínimos; interpolação linear entre os pontos. */
  pool: LevelCurve;
  gems: {
    skillGemLevel: LevelCurve;
    unusedSpiritWarnAt: number;
  };
  slots: { levelingItemGap: number };
}

/** Pontos `(nível, mínimo)` em ordem crescente de nível. */
export type LevelCurve = Array<{ level: number; minimum: number }>;

export function parseFundamentalsRules(
  json: string,
): Result<FundamentalsRules, JsonReadError> {
  return readJson(json, (raw) => {
    const root = asObject(raw, "$");
    const res = asObject(root.resistances, "$.resistances");
    const pool = asObject(root.pool, "$.pool");
    const gems = asObject(root.gems, "$.gems");
    const slots = asObject(root.slots, "$.slots");

    const chaosTargets = optionalArray(
      res,
      "chaosTargets",
      "$.resistances",
    ).map((item, i) => {
      const path = `$.resistances.chaosTargets[${i}]`;
      const obj = asObject(item, path);
      return {
        fromLevel: requiredNumber(obj, "fromLevel", path),
        minimum: requiredNumber(obj, "minimum", path),
      };
    });
    assertAscending(
      chaosTargets.map((t) => t.fromLevel),
      "$.resistances.chaosTargets",
    );

    return {
      patch: requiredString(root, "patch", "$"),
      resistances: {
        elementalCap: requiredNumber(res, "elementalCap", "$.resistances"),
        chaosTargets,
      },
      pool: readCurve(pool, "points", "$.pool"),
      gems: {
        skillGemLevel: readCurve(gems, "skillGemLevel", "$.gems"),
        unusedSpiritWarnAt: requiredNumber(
          gems,
          "unusedSpiritWarnAt",
          "$.gems",
        ),
      },
      slots: {
        levelingItemGap: requiredNumber(slots, "levelingItemGap", "$.slots"),
      },
    };
  });
}

function readCurve(
  obj: Record<string, unknown>,
  key: string,
  path: string,
): LevelCurve {
  const curve = optionalArray(obj, key, path).map((item, i) => {
    const text = `${path}.${key}[${i}]`;
    const point = asObject(item, text);
    return {
      level: requiredNumber(point, "level", text),
      minimum: requiredNumber(point, "minimum", text),
    };
  });

  if (!curve.length) {
    throw new FieldError(`${path}.${key}`, "non-empty array");
  }

  assertAscending(
    curve.map((part) => part.level),
    `${path}.${key}`,
  );
  return curve;
}

function assertAscending(values: number[], path: string): void {
  if (values.some((value, i) => i > 0 && value <= values[i - 1])) {
    throw new FieldError(path, "levels in ascending order");
  }
}

/**
 * Mínimo esperado no nível: interpolação linear entre os pontos, valor do último
 * ponto acima dele e `undefined` abaixo do primeiro (cedo demais para cobrar).
 */
export function curveAt(curve: LevelCurve, level: number): number | undefined {
  if (level < curve[0].level) {
    return undefined;
  }

  for (let i = 1; i < curve.length; i++) {
    const left = curve[i - 1];
    const right = curve[i];

    if (level <= right.level) {
      return (
        left.minimum +
        ((right.minimum - left.minimum) * (level - left.level)) /
          (right.level - left.level)
      );
    }
  }

  return curve[curve.length - 1].minimum;
}

/** Alvo de chaos no nível (degraus). */
export function chaosTargetAt(
  rules: FundamentalsRules,
  level: number,
): number | undefined {
  let target: number | undefined;

  for (const t of rules.resistances.chaosTargets) {
    if (t.fromLevel <= level) {
      target = t.minimum;
    }
  }

  return target;
}
