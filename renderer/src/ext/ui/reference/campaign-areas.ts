import type { CampaignArea, QuestReward } from "../../core/reference/areas";
import type { sightRows } from "../../core/reference/area-sights";
import { tierModText } from "../../adapters/ee2-data/crafting-text";
import type { SightChip } from "../area/sight-chips";

/** Uma área da campanha pronta para a tela. */
export interface AreaRow {
  area: CampaignArea;
  name: string;
  places: Array<{
    row: ReturnType<typeof sightRows>[number];
    chip: SightChip;
    reward?: ReturnType<typeof rewardView>;
  }>;
  haystack: string;
}

/** Várias linhas de uma recompensa numa frase só, no idioma do jogo. */
function joinLines(lines: string[]) {
  const views = lines.map(tierModText);
  return {
    text: views.map((v) => v.text).join(", "),
    translated: views.every((v) => v.translated),
  };
}

export function rewardView(r: QuestReward) {
  return {
    stats: r.stats.map(tierModText),
    options: r.options.map(joinLines),
  };
}
