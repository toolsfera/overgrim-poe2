import type { ParsedItem } from "@/parser";
import { ModifierType } from "@/parser/modifiers";
import type { ItemModForFit } from "../../core/build-checker/build-fit";
import { itemLines, modLabel } from "./rare-input";

export function itemModsForFit(item: ParsedItem): ItemModForFit[] {
  const lines = itemLines(item);
  return item.newMods
    .filter((mod) => mod.info.type !== ModifierType.Pseudo)
    .map((mod) => ({
      label: modLabel(mod, lines),
      refs: mod.stats.map((stat) => stat.stat.ref),
    }));
}
