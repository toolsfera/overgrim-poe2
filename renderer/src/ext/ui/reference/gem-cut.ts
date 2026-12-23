import type { Gem } from "../../core/reference/gems";
import { useExtI18n } from "../i18n";

/** Onde a gema está na lista de corte do jogo: que pedra bruta ela pede e em que grupo aparece. */
export function useGemCut() {
  const { t } = useExtI18n();
  const groups = (gem: Gem) =>
    gem.groups
      .map((id) => t(`reference.gems.group.${id.replace(/\W+/g, "_")}`))
      .join(", ");
  const cutText = (gem: Gem): string =>
    gem.tier
      ? t(`reference.gems.cut.${gem.support ? "support" : "skill"}`, {
          level: gem.tier,
          groups: groups(gem),
        })
      : t("reference.gems.cut.none");
  return { groups, cutText };
}
