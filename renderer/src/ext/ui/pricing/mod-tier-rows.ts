import { computed, ref, toRaw, watch, type Ref } from "vue";
import type { ParsedItem } from "@/parser";
import type { ParsedModifier } from "@/parser/advanced-mod-desc";
import { AppConfig } from "../../adapters/ee2/config";
import { getAddonSettings } from "../../adapters/ee2-config/addon-settings";
import {
  canShowModTiers,
  itemModTiers,
} from "../../adapters/ee2-item/mod-tier-input";
import { loadModTiers } from "../../adapters/ext-data/load-crafting-data";
import type { ModTierData, TierReport } from "../../core/crafting/mod-tiers";
import { tierGrade, type TierGrade } from "../../core/pricing/tier-grade";
import { formatNumber, useExtI18n } from "../i18n";
import { formatTierTooltipBody } from "./pricing-messages";

export { tierGrade };

export type TierStatus = "best" | "cap" | "reach" | "none";

export interface ModTierRow {
  /** O mod do item de onde a linha veio. */
  modifier: ParsedModifier;
  label: string;
  fractured: boolean;
  status: TierStatus;
  rank?: number;
  total: number;
  tier: string;
  /** Quão bom é o tier, em palavra: ninguém precisa saber que T1 é o melhor. */
  grade?: TierGrade;
  gradeText: string;
  tierHint: string;
  statusText: string;
  statusHint: string;
  bestRankAtLevel?: number;
  nextLevel?: number;
  roll?: string;
  rollPct?: number;
  rollHint?: string;
  rollLevel?: "low" | "mid" | "high";
}

type Translate = (key: string, ...args: unknown[]) => string;

export function tierStatus(report: TierReport): TierStatus {
  if (!report.rank) {
    return "none";
  }

  if (report.rank === 1) {
    return "best";
  }

  if (!report.bestRankAtLevel || report.rank <= report.bestRankAtLevel) {
    return "cap";
  }

  return "reach";
}

/** Em PoE o número menor é o melhor; o tooltip diz isso com todas as letras. */
function tierHint(rank: number | undefined, total: number, t: Translate) {
  if (!rank) {
    return t("crafting.tiers.unknown");
  }

  if (rank === 1) {
    return t("crafting.tiers.tier_hint_best", { total });
  }

  if (rank >= total) {
    return t("crafting.tiers.tier_hint_worst", { rank, total });
  }

  return t("crafting.tiers.tier_hint", { rank, total, above: rank - 1 });
}

/** "26%"; a faixa vem em valores do EE2 (média nos mods de dois números). */
function rollText(
  report: TierReport,
  t: Translate,
  num: (value: number) => string,
): Pick<ModTierRow, "roll" | "rollPct" | "rollHint" | "rollLevel"> {
  if (report.rollQuality === undefined) {
    return {};
  }

  const pct = Math.round(report.rollQuality * 100);
  const stat = report.current?.stats[0];
  return {
    roll: t("crafting.tiers.roll", { pct: `${pct}%` }),
    rollPct: pct,
    rollHint:
      stat?.min !== undefined && stat.max !== undefined
        ? t("crafting.tiers.roll_hint", {
            min: num(stat.min),
            max: num(stat.max),
          })
        : undefined,
    rollLevel: pct >= 80 ? "high" : pct < 30 ? "low" : "mid",
  };
}

/** Num tier bom é o roll que decide o valor da peça; num fraco ele só distrai. */
export function showsRoll(row: Pick<ModTierRow, "grade" | "rollPct">): boolean {
  return (
    row.rollPct !== undefined && (row.grade === "good" || row.grade === "top")
  );
}

/** Tudo sobre o tier de um mod, uma frase por linha, para a dica do mouse. */
export function tierRowHint(row: ModTierRow, t: Translate): string {
  return [
    row.label,
    `${row.gradeText}. ${row.tierHint}`,
    row.status === "reach" ? `${row.statusText}. ${row.statusHint}` : "",
    row.roll ? `${t("crafting.tiers.roll_short")}: ${row.roll}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

export function tierTooltipTitle(rows: readonly ModTierRow[]): string {
  return rows
    .map((row) => row.label)
    .filter(Boolean)
    .join(" · ");
}

export function tierTooltipBody(
  rows: readonly ModTierRow[],
  locale: string,
): string {
  return rows
    .map((row) => {
      const body = formatTierTooltipBody(row, locale);
      return rows.length > 1 ? `${row.label}\n${body}` : body;
    })
    .filter(Boolean)
    .join("\n\n");
}

/** Uma linha por mod do item que bate com algum tier conhecido da base. */
export function buildModTierRows(
  item: ParsedItem,
  data: ModTierData,
  t: Translate,
  num: (value: number) => string,
): ModTierRow[] {
  const mods = itemModTiers(item, data) ?? [];
  return mods
    .filter((mod) => mod.report)
    .map((mod) => {
      const report = mod.report!;
      const status = tierStatus(report);
      const above = report.rank && report.rank > 1 ? report.rank - 1 : 0;
      return {
        modifier: mod.modifier,
        label: mod.label,
        fractured: mod.fractured,
        status: status,
        rank: report.rank,
        total: report.total,
        tier: report.rank
          ? t("crafting.tiers.tier", { rank: report.rank, total: report.total })
          : "",
        grade: report.rank ? tierGrade(report.rank, report.total) : undefined,
        gradeText: report.rank
          ? t(`crafting.tiers.grade.${tierGrade(report.rank, report.total)}`)
          : "",
        tierHint: tierHint(report.rank, report.total, t),
        statusText:
          status === "best"
            ? t("crafting.tiers.best")
            : status === "cap"
              ? t("crafting.tiers.at_cap")
              : status === "reach"
                ? t("crafting.tiers.can_reach", {
                    rank: report.bestRankAtLevel,
                  })
                : "",
        statusHint: above
          ? t("crafting.tiers.next_hint", {
              rank: above,
              level: report.nextLevel,
            })
          : t("crafting.tiers.best_hint", { level: report.best.level }),
        bestRankAtLevel: report.bestRankAtLevel,
        nextLevel: report.nextLevel,
        ...rollText(report, t, num),
      };
    });
}

/**
 * Linhas de tier dos mods do item, já com os dados carregados. `force` ignora a
 * opção "mostrar tiers" do price check (janela de qualidade do item).
 */
export function useModTierRows(
  item: Ref<ParsedItem> | (() => ParsedItem),
  options: { force?: () => boolean | undefined } = {},
) {
  const { t, locale } = useExtI18n();
  const num = (value: number) => formatNumber(value, locale.value);
  const getItem = typeof item === "function" ? item : () => item.value;

  const visible = computed(
    () =>
      (options.force?.() ||
        getAddonSettings(AppConfig()).priceCheck.showModTiers) &&
      canShowModTiers(getItem()),
  );

  const data = ref<ModTierData | null>(null);
  const loadError = ref<string | null>(null);
  let loaded = false;
  watch(
    visible,
    (isVisible) => {
      if (!isVisible || loaded) {
        return;
      }

      loaded = true;
      loadModTiers()
        .then((result) =>
          result.match(
            (value) => (data.value = value),
            (error) => (loadError.value = error),
          ),
        )
        .catch((error: unknown) => (loadError.value = String(error)));
    },
    { immediate: true },
  );

  const rows = computed(() =>
    data.value && visible.value
      ? buildModTierRows(getItem(), data.value, t, num)
      : [],
  );

  /** Linhas dos mods dados (um filtro pode juntar vários mods do item). */
  function rowsFor(modifiers: readonly ParsedModifier[]): ModTierRow[] {
    const wanted = new Set(modifiers.map((modifier) => toRaw(modifier)));
    return rows.value.filter((row) => wanted.has(toRaw(row.modifier)));
  }

  return { visible, rows, loadError, rowsFor };
}
