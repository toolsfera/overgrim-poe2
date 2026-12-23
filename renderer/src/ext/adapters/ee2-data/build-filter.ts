import { ITEM_BY_REF } from "@/assets/data";
import type { BuildAnalysis } from "../../core/build-checker/analyze-build";
import { mainDefences } from "../../core/loot-filter/build-gear";
import type { BuildDefence, BuildFilter } from "../../core/loot-filter/types";
import { weaponClassesOfBuild } from "./weapon-class";

const ARMOUR_SLOTS: ReadonlySet<string> = new Set([
  "helmet",
  "body",
  "gloves",
  "boots",
]);

/** Defesas de uma base em inglês, sem qualidade nem mods. */
export function baseDefences(
  baseType: string,
): Partial<Record<BuildDefence, number>> {
  const armour = ITEM_BY_REF("ITEM", baseType)?.[0]?.armour;
  return {
    armour: armour?.ar?.[0],
    evasion: armour?.ev?.[0],
    energyShield: armour?.es?.[0],
  };
}

/** Bases em que um único cai (em inglês). */
export function uniqueBases(name: string): string[] {
  return (ITEM_BY_REF("UNIQUE", name) ?? []).flatMap((item) =>
    item.unique ? [item.unique.base] : [],
  );
}

/** Nomes dos únicos que o personagem veste e que o guia pede. */
export function uniquesOfBuild(build: BuildAnalysis): string[] {
  const worn = build.character.items.flatMap((item) =>
    item.rarity === "unique" && item.name ? [item.name] : [],
  );
  const guide = Object.values(build.slots ?? {}).flatMap(
    (slot) => slot?.uniqueName ?? [],
  );
  return [...new Set([...guide, ...worn])].filter(
    (name) => uniqueBases(name).length > 0,
  );
}

/** O que a build carregada veste, no vocabulário do filtro. */
export function buildFilterOf(
  build: BuildAnalysis,
): Required<
  Pick<BuildFilter, "weaponClasses" | "defences" | "uniques" | "uniqueNames">
> {
  const guide = Object.entries(build.slots ?? {}).map(([slot, gear]) => ({
    slot,
    baseType: gear?.baseType,
  }));
  const pieces = [...build.character.items, ...guide];
  const uniqueNames = uniquesOfBuild(build);
  return {
    weaponClasses: weaponClassesOfBuild(pieces),
    defences: mainDefences(
      pieces
        .filter((piece) => ARMOUR_SLOTS.has(piece.slot) && piece.baseType)
        .map((piece) => baseDefences(piece.baseType!)),
    ),
    uniques: [...new Set(uniqueNames.flatMap(uniqueBases))].sort(),
    uniqueNames,
  };
}
