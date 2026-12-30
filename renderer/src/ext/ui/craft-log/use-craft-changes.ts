import { computed, ref, watch, type Ref } from "vue";
import type { ItemCategory } from "@/parser";
import { localItemName } from "../../adapters/ee2-data/crafting-text";
import { fitWeight } from "../../core/build-checker/build-fit";
import {
  diffItems,
  type CraftAction,
  type ItemSnapshot,
} from "../../core/crafting/item-diff";
import { useFitBuild } from "../build-checker/use-fit-build";
import { formatNumber, intlLocale, useExtI18n } from "../i18n";
import { OPTION_ITEM, useWorkshopSteps } from "../upgrade/workshop-steps";

interface ChangeRow {
  kind: "added" | "removed" | "changed";
  before?: string;
  after?: string;
  delta?: number;
  reason?: string;
}

interface CraftHistory {
  id: string | number;
  steps: ItemSnapshot[];
}

/** O que mudou na peça entre dois passos do craft e se isso ajudou a build. */
export function useCraftChanges(open: Readonly<Ref<CraftHistory | undefined>>) {
  const { t, locale } = useExtI18n();
  const { reasonText } = useWorkshopSteps();

  const view = ref<"last" | "total">("last");
  const viewTabs = computed(() =>
    (["last", "total"] as const).map((value) => ({
      value,
      label: t(`craft_log.view.${value}`),
    })),
  );
  /** Passo escolhido na linha do tempo; `null` acompanha o mais novo. */
  const pinned = ref<number | null>(null);
  watch(
    () => [open.value?.id, open.value?.steps.length],
    () => (pinned.value = null),
  );

  function showView(value: "last" | "total") {
    view.value = value;
    pinned.value = null;
  }

  const steps = computed<ItemSnapshot[]>(() => open.value?.steps ?? []);
  const now = computed(() => steps.value[steps.value.length - 1]);
  const toIndex = computed(() => pinned.value ?? steps.value.length - 1);
  const fromIndex = computed(() =>
    pinned.value === null && view.value === "total" ? 0 : toIndex.value - 1,
  );
  const diff = computed(() =>
    diffItems(steps.value[fromIndex.value], steps.value[toIndex.value]),
  );

  function nameOf(action: CraftAction | undefined): string {
    return action ? localItemName(OPTION_ITEM[action]) : "";
  }

  /** Vários passos juntos não têm uma moeda só. */
  const actionName = computed(() =>
    toIndex.value - fromIndex.value === 1 ? nameOf(diff.value.action) : "",
  );

  const { fitBuild, reasonsFor } = useFitBuild(
    () => now.value?.category as ItemCategory | undefined,
  );
  const changes = computed<ChangeRow[]>(() => {
    const mods = diff.value.stats.flatMap((change): ChangeRow[] => {
      if (change.kind === "kept") {
        return [];
      }

      const stat = change.kind === "removed" ? change.before : change.after;
      const reason = reasonsFor(stat.label, [stat.ref])[0];
      return [
        {
          kind: change.kind,
          before: change.kind === "added" ? undefined : change.before.label,
          after: change.kind === "removed" ? undefined : change.after.label,
          delta: change.kind === "changed" ? change.delta : undefined,
          reason: reason && reasonText(reason),
        },
      ];
    });
    const props = diff.value.props.map(({ prop, before, after }): ChangeRow => {
      const label = t(`craft_log.props.${prop}`);
      return {
        kind: "changed",
        before: `${label}: ${formatNumber(before, locale.value)}`,
        after: `${label}: ${formatNumber(after, locale.value)}`,
        delta: after - before,
      };
    });
    return [...mods, ...props];
  });
  const kept = computed(() =>
    diff.value.stats.flatMap((stat) =>
      stat.kind === "kept" ? [stat.after.label] : [],
    ),
  );

  /** Compara quanto os mods de cada lado ajudam a build; valor que subiu desempata. */
  const verdict = computed(() => {
    if (!fitBuild.value) {
      return undefined;
    }

    let score = 0;

    for (const change of diff.value.stats) {
      if (change.kind === "kept") {
        continue;
      }

      const stat = change.kind === "removed" ? change.before : change.after;
      const weight = fitWeight(reasonsFor(stat.label, [stat.ref]));

      if (change.kind === "added") {
        score += weight;
      } else if (change.kind === "removed") {
        score -= weight;
      } else if (change.delta && change.before.value) {
        score += (weight * change.delta) / Math.abs(change.before.value);
      }
    }

    if (Math.abs(score) < 0.005) {
      return "same";
    }

    return score > 0 ? "better" : "worse";
  });

  const time = computed(
    () =>
      new Intl.DateTimeFormat(intlLocale(locale.value), {
        hour: "2-digit",
        minute: "2-digit",
      }),
  );
  const timeline = computed(() =>
    steps.value
      .map((step, index) => ({
        index,
        time: time.value.format(step.at),
        label: index
          ? nameOf(diffItems(steps.value[index - 1], step).action) ||
            t("craft_log.unknown_action")
          : t("craft_log.start"),
      }))
      .reverse(),
  );

  return {
    view,
    viewTabs,
    pinned,
    showView,
    steps,
    now,
    toIndex,
    diff,
    actionName,
    fitBuild,
    changes,
    kept,
    verdict,
    timeline,
  };
}
