import type { LookupKind } from "../../core/lookup/lookup";
import { isRunicVariant } from "../../core/reference/bases";
import { guideQueries } from "../crafting/guide-query-store";
import { basesState } from "../reference/bases-store";
import { gemsState } from "../reference/gems-store";
import { campaignState } from "../reference/campaign-store";

/** Widget de cada guia que a busca geral abre. */
export const GUIDE_WIDGET: Record<LookupKind, string> = {
  unique: "ext-unique-ranking",
  gem: "ext-gems",
  base: "ext-bases",
  essence: "ext-essences",
  omen: "ext-omens",
  augment: "ext-augments",
  area: "ext-campaign",
};

export interface LookupTarget {
  kind: LookupKind;
  id: string;
  label: string;
  group?: string;
}

/**
 * Deixa o guia já filtrado na linha escolhida: a busca do guia recebe o nome
 * e os filtros que esconderiam a linha voltam ao padrão. Devolve o widget a abrir.
 */
export function prepareGuide(target: LookupTarget): string {
  const query = target.label;

  switch (target.kind) {
    case "unique":
      guideQueries.ranking = query;
      // A categoria escolhida no ranking poderia esconder o único.
      guideQueries.rankingReset++;
      break;
    case "essence":
      guideQueries.essences = query;
      break;
    case "omen":
      guideQueries.omens = query;
      break;
    case "augment":
      guideQueries.augments = query;
      break;
    case "gem":
      gemsState.kind = null;
      gemsState.attribute = null;
      gemsState.supportsFor = null;
      gemsState.query = query;
      break;
    case "base":
      if (target.group) {
        basesState.itemClass = target.group;
      }

      basesState.runic = isRunicVariant(target.id);
      // A base procurada tem de aparecer, sirva ou não para a build.
      basesState.forBuild = false;
      basesState.profile = null;
      basesState.query = query;
      break;
    case "area":
      campaignState.onlyRewards = false;
      campaignState.query = query;
      break;
  }

  return GUIDE_WIDGET[target.kind];
}
