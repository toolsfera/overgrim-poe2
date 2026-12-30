import { catalogTier, type CatalogTier } from "./catalog";
import { customSoundFile } from "./custom-sounds";
import { blocksOf } from "./parse-filter";
import type { FilterDocument } from "./types";

/** Um dos sons do Overgrim e as regras que o tocam neste filtro. */
export interface BoardSound {
  file: string;
  /** Para tocar igual ao jogo: o número, o volume e o `$type` da primeira regra. */
  id: number;
  volume: number;
  type?: string;
  tiers: CatalogTier[];
}

/** Do que mais importa ouvir ao que toca toda hora. */
const ORDER = [
  "top-currency",
  "top-unique",
  "top-gem",
  "top-key",
  "ec-01",
  "cat-unique",
  "cat-gem",
  "cat-exotic",
  "cat-relic",
  "cat-gear",
  "ec-05",
  "ec-04",
  "ec-02",
  "ec-03",
].map((name) => `${name}.mp3`);

const rank = (file: string) => {
  const index = ORDER.indexOf(file);
  return index < 0 ? ORDER.length : index;
};

/** Só o que o jogo vai tocar de verdade: regra escondida ou comentada não conta. */
export function soundBoard(doc: FilterDocument): BoardSound[] {
  const board = new Map<string, BoardSound>();

  for (const block of blocksOf(doc)) {
    const tier = catalogTier(block);
    const { sound } = tier.visuals;

    if (!sound || !tier.visible) {
      continue;
    }

    const file = customSoundFile(sound.id, block.type);
    const entry = board.get(file);

    if (entry) {
      entry.tiers.push(tier);
    } else {
      board.set(file, { file, ...sound, type: block.type, tiers: [tier] });
    }
  }

  return [...board.values()].sort(
    (left, right) =>
      rank(left.file) - rank(right.file) || left.file.localeCompare(right.file),
  );
}
