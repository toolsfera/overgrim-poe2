import {
  rewardKey,
  type CampaignArea,
  type QuestReward,
} from "../../core/reference/areas";
import { areaSights } from "../area/sights-store";
import { gameName } from "../game-names";
import { useExtI18n } from "../i18n";
import { rewardText } from "./reward-text";

/** Áreas e recompensas da campanha com o nome que o jogo escreve no idioma do jogo. */
export function useCampaignNames() {
  const { t } = useExtI18n();

  const areaText = (area: Pick<CampaignArea, "id" | "name">) => {
    const known = areaSights.value.get(area.id);
    return known ? gameName(known.name) : area.name;
  };
  /** De quem ou de onde sai a recompensa: os guias em inglês usam o nome antigo dela. */
  const questText = (area: Pick<CampaignArea, "id">, reward: QuestReward) => {
    const sight = areaSights.value
      .get(area.id)
      ?.sights.find((sight) => sight.reward === rewardKey(reward));
    return sight ? gameName(sight.name) : reward.quest;
  };
  const bonusText = (reward: QuestReward) =>
    rewardText(reward.stats, reward.options, t("reference.campaign.now.or"));

  return { areaText, questText, bonusText };
}
