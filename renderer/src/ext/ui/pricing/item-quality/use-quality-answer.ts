import { computed, type Ref } from "vue";
import type { ParsedItem } from "@/parser";
import { getAddonSettings } from "../../../adapters/ee2-config/addon-settings";
import { AppConfig } from "../../../adapters/ee2/config";
import { diagnosisItemOf } from "../../../adapters/ee2-item/diagnosis-input";
import type { BuildForFit } from "../../../core/build-checker/build-fit";
import { itemAnswer, type FitLevel } from "../../../core/crafting/item-answer";
import type { DiagnosisCatalog } from "../../../core/crafting/item-diagnosis";
import { itemPotential } from "../../../core/crafting/potential";
import type { ModGuide } from "../../build-checker/mod-guide";
import { selectedBuild } from "../../build-checker/selected-build";
import { formatNumber, useExtI18n } from "../../i18n";
import { formatAnswerExplain } from "../answer-explain";
import type { AnswerPill } from "../ItemAnswer.vue";
import { publishTo } from "../joint-view";
import { useBaseValue } from "../use-base-value";
import type { useItemComparison } from "../use-item-comparison";
import { usePriceText } from "../use-price-text";
import { fitLevel } from "./use-quality-mods";

const FIT_LEVEL = { good: "good", some: "fair", none: "bad" } as const;
const SWAP_LEVEL = {
  better: "good",
  empty: "good",
  even: "fair",
  worse: "bad",
} as const;
const MARKET_LEVEL = { keep: "good", maybe: "fair", low: "bad" } as const;

/** O veredito da peça: a conta, a frase do topo, os selos e o que se publica para a faixa. */
export function useQualityAnswer(input: {
  item: () => ParsedItem;
  embedded: () => boolean;
  compare: ReturnType<typeof useItemComparison>;
  catalog: Readonly<Ref<DiagnosisCatalog>>;
  fitBuild: Readonly<Ref<BuildForFit | null>>;
  modGuide: Readonly<Ref<ModGuide | undefined>>;
  modRows: Readonly<Ref<ReadonlyArray<{ reasons: readonly unknown[] }>>>;
  fit: Readonly<Ref<FitLevel | undefined>>;
  usefulCount: Readonly<Ref<number>>;
  openAffixes: Readonly<Ref<{ prefixes: number; suffixes: number }>>;
  valued: Readonly<Ref<boolean>>;
}) {
  const { t, locale } = useExtI18n();
  const num = (value: number) => formatNumber(value, locale.value);
  const build = selectedBuild;
  const { catalog, fitBuild, modGuide, modRows, fit, usefulCount, valued } =
    input;
  const {
    active,
    candidateMods,
    comparison,
    currentMods,
    equippedName,
    equippedText,
    fromGuide,
    replacedSlotLabel,
    replacesText,
    rows: comparisonRows,
    swap,
    worn,
    wornBy,
  } = input.compare;

  const buildName = computed(() => {
    const character = build.value?.character;

    if (!character) {
      return "";
    }

    return t("build_checker.summary", {
      cls: character.ascendancy ?? character.className ?? "?",
      level: character.level,
    });
  });

  const { value, change, price } = useBaseValue(
    input.item,
    () => usefulCount.value,
    () => input.openAffixes.value,
    () => valued.value,
  );
  /** Só para peça inacabada, com build escolhida; dá para desligar nas configurações. */
  const potential = computed(() => {
    const { tiers } = catalog.value;

    if (
      !getAddonSettings(AppConfig()).priceCheck.showPotential ||
      !fitBuild.value ||
      !tiers ||
      !valued.value ||
      !active.value ||
      input.item().isUnmodifiable
    ) {
      return undefined;
    }

    return itemPotential({
      item: diagnosisItemOf(input.item(), tiers),
      build: fitBuild.value,
      tiers,
      candidate: candidateMods.value,
      current: currentMods.value,
    });
  });
  const answerInput = computed(() => ({
    potential: potential.value?.beats === true,
    fit: fit.value,
    swap: swap.value,
    build: value.value?.build,
    market: value.value?.market,
  }));
  const answer = computed(() =>
    value.value || fit.value || swap.value
      ? itemAnswer(answerInput.value)
      : undefined,
  );
  const answerExplain = computed(() =>
    formatAnswerExplain(
      {
        worn: worn.value,
        wornBy: wornBy.value,
        slotLabel: replacedSlotLabel.value,
        equippedLabel: equippedText.value,
        swap: swap.value,
        comparison: comparison.value,
        rows: comparisonRows.value,
        fromGuide: fromGuide.value,
        potentialBeats: potential.value?.beats === true,
        fitUseful: modRows.value.filter((row) => row.reasons.length).length,
        fitTotal: modRows.value.length,
        guideName: modGuide.value?.name,
      },
      locale.value,
    ),
  );
  publishTo(
    "answer",
    () =>
      answer.value && {
        key: answer.value.key,
        swap: swap.value,
        worn: worn.value,
        replaces: replacesText.value,
        explain: answerExplain.value,
      },
  );
  const headline = computed(() => {
    if (!answer.value) {
      return "";
    }

    if (worn.value) {
      return t("quality.replace.worn_headline");
    }

    const name = equippedName.value;
    const key = answer.value.key;

    if (key === "work") {
      return name
        ? t("quality.answer.headline.work_named", { name })
        : t("quality.answer.headline.work");
    }

    if (swap.value === "worse" && name) {
      return t(`quality.answer.headline.${key}_named`, { name });
    }

    if (key === "discard" && !swap.value) {
      return t("quality.answer.headline.discard_without_swap");
    }

    if (key === "sell" && !swap.value) {
      return t("quality.answer.headline.sell_without_swap");
    }

    return t(`quality.answer.headline.${key}`);
  });
  /**
   * Ao lado do preço esta coluna só responde se a peça serve: vender ou descartar é assunto da faixa do topo
   * e da coluna de venda. Sem build, a conta é a do guia ou modelo.
   */
  const shownAnswer = computed(() => {
    if (!input.embedded()) {
      return (
        answer.value && { tone: answer.value.tone, headline: headline.value }
      );
    }

    if (worn.value) {
      return { tone: "go" as const, headline: headline.value };
    }

    if (swap.value) {
      const { key, tone } = itemAnswer({
        swap: swap.value,
        potential: answerInput.value.potential,
      });
      const name = equippedName.value;
      const named = name && (key === "no_swap" || key === "work");
      return {
        tone,
        headline: t(`quality.answer.headline.${key}${named ? "_named" : ""}`, {
          name: name ?? "",
        }),
      };
    }

    const guide = modGuide.value;
    const total = modRows.value.length;

    if (!total || (!fitBuild.value && !guide?.priorities.length)) {
      return undefined;
    }

    const useful = modRows.value.filter((row) => row.reasons.length).length;
    const level = fitLevel(useful, total);
    const side = fitBuild.value ? "verdict." : `${guide?.kind}.fit_`;
    return {
      tone: ({ good: "go", some: "maybe", none: "no" } as const)[level],
      headline: t(`quality.${side}${level}`, {
        useful: num(useful),
        total: num(total),
        name: guide?.name ?? "",
      }),
    };
  });

  const divinesText = usePriceText();
  /** Preço que o Ctrl+D já achou para esta peça, no lugar da estimativa. */
  const priceText = computed(() =>
    price.value
      ? t("quality.answer.pill.market.seen", [divinesText(price.value.divines)])
      : "",
  );
  const pills = computed<AnswerPill[]>(() => {
    const levels = {
      build: fit.value && FIT_LEVEL[fit.value],
      swap: swap.value && SWAP_LEVEL[swap.value],
      market: value.value && MARKET_LEVEL[value.value.market],
    };
    const labels = {
      build: fit.value
        ? t("quality.answer.pill.build.useful", {
            count: num(usefulCount.value),
            total: num(modRows.value.length),
          })
        : t(
            build.value
              ? "quality.answer.pill.build.unrated"
              : "quality.answer.pill.build.no_build",
          ),
      swap: t(`quality.answer.pill.swap.${swap.value ?? "unrated"}`),
      market:
        priceText.value ||
        t(`quality.answer.pill.market.${value.value?.market ?? "unrated"}`),
    };
    return (["build", "swap", "market"] as const).map((id) => {
      const hints =
        id === "swap"
          ? [equippedText.value, swap.value ? t("quality.compare.note") : ""]
          : (value.value?.reasons
              .filter((reason) => reason.side === id)
              .map((reason) =>
                t(`quality.value.reason.${reason.key}`, reason.params ?? {}),
              ) ?? []);

      if (id === "build") {
        hints.unshift(buildName.value || t("quality.no_build"));
      }

      if (id !== "swap" && change.value?.[id]) {
        hints.push(
          t(
            change.value[id] > 0
              ? "quality.value.went_up"
              : "quality.value.went_down",
          ),
        );
      }

      return {
        id,
        label: t(`quality.answer.label.${id}`),
        value: labels[id],
        level: levels[id],
        title: hints.filter(Boolean).join("\n"),
      };
    });
  });

  return {
    potential,
    answerInput,
    answerExplain,
    shownAnswer,
    pills,
  };
}
