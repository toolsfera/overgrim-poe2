import { hideBlock } from "./strictness";
import type { FilterBlock, FilterDocument } from "./types";
import { quotedValues } from "./visuals";

/** Blocos de arma da campanha (`leveling->rare->weapons`, `leveling->normalmagic->weapons`). */
function isLevelingWeapon(block: FilterBlock): boolean {
  const type = block.type ?? "";
  return type.startsWith("leveling->") && type.endsWith("->weapons");
}

function classesOf(block: FilterBlock): string[] {
  const line = block.lines.find(
    (line) => !line.commented && line.keyword === "Class",
  );
  return line ? quotedValues(line.text) : [];
}

function levelingWeaponBlocks(doc: FilterDocument): FilterBlock[] {
  return doc.items.filter(
    (i): i is FilterBlock =>
      i.kind === "block" && !i.commented && isLevelingWeapon(i),
  );
}

/** Classes de arma citadas nos blocos de campanha (opções da tela da build). */
export function weaponClassesInFilter(doc: FilterDocument): string[] {
  const all = levelingWeaponBlocks(doc).flatMap(classesOf);
  return [...new Set(all)].sort();
}

/** Chaves dos blocos de arma da campanha que a build não usa. */
export function buildHiddenTiers(
  doc: FilterDocument,
  weaponClasses: string[],
): string[] {
  if (weaponClasses.length === 0) {
    return [];
  }

  return levelingWeaponBlocks(doc)
    .filter((block) => block.action === "Show")
    .filter((block) => {
      const classes = classesOf(block);
      return (
        classes.length > 0 &&
        !classes.some((text) => weaponClasses.includes(text))
      );
    })
    .map((block) => block.key);
}

/** Esconde os blocos de arma da campanha que a build não usa. */
export function applyBuildAdjust(
  doc: FilterDocument,
  weaponClasses: string[],
): FilterDocument {
  const hidden = new Set(buildHiddenTiers(doc, weaponClasses));
  return {
    ...doc,
    items: doc.items.map((i) =>
      i.kind === "block" && hidden.has(i.key) ? hideBlock(i) : i,
    ),
  };
}
