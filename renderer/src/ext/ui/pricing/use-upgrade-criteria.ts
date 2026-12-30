import { computed } from "vue";
import { pseudoStatByRef } from "@/assets/data";
import type { BaseType } from "@/assets/data";
import type { ItemCategory } from "@/parser";
import { CATEGORY_TO_TRADE_ID } from "../../adapters/ee2/trade";
import {
  skillBaseFor,
  uniqueForTrade,
} from "../../adapters/ee2-data/skill-base";
import { priorityTradeId } from "../../adapters/ee2-data/trade-stat-id";
import {
  guideBaseFor,
  guidePrioritiesFor,
  guideUniqueFor,
} from "../../adapters/ee2-item/item-slot";
import {
  topUpgradeStats,
  upgradeMinMatches,
  upgradeSteps,
  type UpgradeStrictness,
} from "../../core/build-checker/guide-upgrade";
import { upgradeTargets } from "../../core/build-checker/upgrade-search";
import { selectedBuild } from "../build-checker/selected-build";
import { useExtI18n } from "../i18n";
import { plainPriority, usePriorityLabel } from "./priority-label";

/** O que a busca do próximo upgrade pede: tipo, nível, stats do guia, única ou base. */
export function useUpgradeCriteria(input: {
  category: () => ItemCategory | undefined;
  info: () => BaseType | undefined;
}) {
  const { t } = useExtI18n();
  const priorityLabel = usePriorityLabel();
  const build = selectedBuild;
  const category = computed(() => {
    const current = input.category();
    return current ? CATEGORY_TO_TRADE_ID.get(current) : undefined;
  });

  /** Stats do guia que o trade conhece; sem guia, as lacunas da build. */
  const guideStats = computed(() =>
    guidePrioritiesFor(input.category(), build.value?.slots).flatMap(
      (priority) => {
        const id = priorityTradeId(priority);
        return id
          ? [
              {
                id,
                rank: priority.rank,
                label: plainPriority(priorityLabel(priority)),
              },
            ]
          : [];
      },
    ),
  );
  const fromGuide = computed(() => guideStats.value.length > 0);
  const gapStats = computed(() =>
    build.value
      ? upgradeTargets(
          build.value.findings,
          build.value.character.stats,
        ).flatMap((target, index) => {
          const id = pseudoStatByRef(target.ref)?.trade.ids.pseudo?.[0];
          return id
            ? [
                {
                  id,
                  rank: index + 1,
                  label: t(`upgrade.references.${target.id}`),
                },
              ]
            : [];
        })
      : [],
  );
  const stats = computed(() => {
    const all = fromGuide.value ? guideStats.value : gapStats.value;
    const top = new Set(topUpgradeStats(all).map((stat) => stat.id));
    const seen = new Set<string>();
    return all.filter((stat) => {
      if (!top.has(stat.id) || seen.has(stat.id)) {
        return false;
      }

      seen.add(stat.id);
      return true;
    });
  });
  const minMatches = computed(() => upgradeMinMatches(stats.value.length));

  /** Única que o guia pede para o lugar: a busca vira por ela. */
  const uniqueTarget = computed(() => {
    const name = guideUniqueFor(input.category(), build.value?.slots);
    return name ? uniqueForTrade(name) : undefined;
  });

  /** Base que concede uma habilidade da build: trocar de base perderia a habilidade. */
  const skillBase = computed(() =>
    skillBaseFor(
      guideBaseFor(input.category(), build.value?.slots),
      input.info(),
    ),
  );

  const searchInput = computed(() => ({
    category: category.value,
    uniqueName: uniqueTarget.value?.trade,
    baseType: skillBase.value?.trade,
    level: build.value?.character.level,
    stats: stats.value,
  }));
  /** Do mais exigente ao mais solto; a única do guia é uma busca só. */
  const steps = computed<UpgradeStrictness[]>(() =>
    uniqueTarget.value ? ["loose"] : upgradeSteps(stats.value.length),
  );

  return {
    build,
    category,
    fromGuide,
    stats,
    minMatches,
    uniqueTarget,
    skillBase,
    searchInput,
    steps,
  };
}
