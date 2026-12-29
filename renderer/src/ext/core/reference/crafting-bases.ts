import {
  asObject,
  FieldError,
  readJson,
  requiredNumber,
  requiredString,
  type JsonObject,
} from "../shared/json-reader";

export type CraftingBasePriority = "preferred" | "alternative";
export interface CommunityCraftingBases {
  itemLevel: number;
  ranks: ReadonlyMap<string, CraftingBasePriority>;
  source: { name: string; version: string; url: string };
}

function readNames(root: JsonObject, key: string): string[] {
  const list = root[key];

  if (!Array.isArray(list) || list.some((entry) => typeof entry !== "string")) {
    throw new FieldError(`$.${key}`, "string[]");
  }

  return list as string[];
}

export function isCraftingItemLevel(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= 100
  );
}

export function parseCommunityCraftingBases(json: string) {
  return readJson<CommunityCraftingBases>(json, (raw) => {
    const root = asObject(raw, "$");
    const source = asObject(root.source, "$.source");
    const itemLevel = requiredNumber(root, "itemLevel", "$");

    if (!isCraftingItemLevel(itemLevel)) {
      throw new FieldError("$.itemLevel", "inteiro de 1 a 100");
    }

    const url = requiredString(source, "url", "$.source");

    if (!URL.canParse(url) || new URL(url).protocol !== "https:") {
      throw new FieldError("$.source.url", "URL HTTPS");
    }

    const ranks = new Map<string, CraftingBasePriority>(
      readNames(root, "alternatives").map((name) => [name, "alternative"]),
    );

    for (const name of readNames(root, "preferred")) {
      ranks.set(name, "preferred");
    }

    return {
      itemLevel,
      ranks,
      source: {
        name: requiredString(source, "name", "$.source"),
        version: requiredString(source, "version", "$.source"),
        url,
      },
    };
  });
}

/** Um bloco de destaque para colocar antes das regras de equipamento do filtro. */
export function craftingBaseFilter(
  names: readonly string[],
  itemLevel: unknown,
): string {
  if (!isCraftingItemLevel(itemLevel)) {
    return "";
  }

  const bases = [...new Set(names)]
    .filter((name) => name.trim() && !/["\\\r\n]/.test(name))
    .sort();

  if (!bases.length) {
    return "";
  }

  return [
    "# Overgrim - crafting bases",
    "Show",
    `  BaseType == ${bases.map((name) => `"${name}"`).join(" ")}`,
    `  ItemLevel >= ${itemLevel}`,
    "  Rarity Normal Magic",
    "  Corrupted False",
    "  Mirrored False",
    "  SetBorderColor 226 183 104 255",
    "  SetFontSize 40",
    "",
  ].join("\n");
}
