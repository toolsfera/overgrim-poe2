import type { BaseItem } from "../../core/reference/bases";
import { tierModText } from "../../adapters/ee2-data/crafting-text";
import { formatNumber, useExtI18n } from "../i18n";

const STATS = ["dps", "armour", "evasion", "energyShield"] as const;

export const joinNote = (...parts: string[]) =>
  parts.filter(Boolean).join(" · ");

/** Como uma base se descreve na ficha da peça: os números dela, o nível e o das habilidades. */
export function useGearBaseText() {
  const { t, locale } = useExtI18n();
  const baseStats = (base: BaseItem) =>
    STATS.filter((key) => base.stats[key]).map(
      (key) =>
        `${t(`reference.bases.stat.${key}`)} ${formatNumber(base.stats[key]!, locale.value)}`,
    );

  /** "Escudo de energia 68", ou o implícito quando a base não tem número próprio. */
  function statsText(base: BaseItem): string {
    const parts = baseStats(base);
    return parts.length
      ? parts.join(", ")
      : base.implicits.map((line) => tierModText(line).text).join(", ");
  }

  const levelText = (base: BaseItem) =>
    t("build_checker.hints.required", [base.level]);
  const skillLevels = (range: string) =>
    t("build_checker.gear.skill_levels", { range: range.replace("-", "–") });

  return { baseStats, statsText, levelText, skillLevels };
}
