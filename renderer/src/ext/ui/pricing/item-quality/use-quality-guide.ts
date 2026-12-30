import { computed } from "vue";
import type { ParsedItem } from "@/parser";
import { uniqueForTrade } from "../../../adapters/ee2-data/skill-base";
import { localizedBaseName } from "../../../adapters/ee2-data/weapon-class";
import {
  guideBaseFor,
  guideUniqueFor,
} from "../../../adapters/ee2-item/item-slot";
import type { ModTierData } from "../../../core/crafting/mod-tiers";
import { selectedBuild } from "../../build-checker/selected-build";
import { formatNumber, useExtI18n } from "../../i18n";
import { usePricingMessages } from "../pricing-messages";
import { useGuidePiece } from "../use-guide-piece";
import type { useItemComparison } from "../use-item-comparison";

/** O que o guia pede para este lugar: cobertura, base, única e tipo de peça. */
export function useQualityGuide(input: {
  item: () => ParsedItem;
  compare: ReturnType<typeof useItemComparison>;
  tiers: () => ModTierData | undefined;
  /** Equipamento com valor de base a avaliar. */
  valued: () => boolean;
}) {
  const { t, locale } = useExtI18n();
  const msg = usePricingMessages();
  const num = (value: number) => formatNumber(value, locale.value);
  const build = selectedBuild;
  const {
    equippedBaseLabel,
    equippedText,
    fromGuide,
    replacedSlotLabel,
    rows: comparisonRows,
    worn,
  } = input.compare;

  const guideCoverageHits = computed(
    () => comparisonRows.value.filter((row) => row.hasCandidate).length,
  );
  const guideCoverage = computed(() => {
    if (!fromGuide.value || !comparisonRows.value.length) {
      return "";
    }

    return t("quality.answer.guide_coverage", {
      hits: num(guideCoverageHits.value),
      total: num(comparisonRows.value.length),
    });
  });
  const guideCoverageTone = computed(() => {
    const hits = guideCoverageHits.value;
    const total = comparisonRows.value.length;

    if (!total || hits === 0) {
      return "muted" as const;
    }

    if (hits >= 3 || hits === total) {
      return "good" as const;
    }

    return "gold" as const;
  });
  const compareHeaderText = computed(() => {
    if (!worn.value) {
      return equippedText.value;
    }

    const slot = replacedSlotLabel.value;
    const name = equippedBaseLabel.value;
    return name
      ? msg.value.compare.worn_prefix
          .replace("{slot}", slot)
          .replace("{name}", name)
      : msg.value.compare.worn_slot_only.replace("{slot}", slot);
  });

  const guideBase = computed(() =>
    guideBaseFor(input.item().category, build.value?.slots),
  );
  const guideUnique = computed(() =>
    guideUniqueFor(input.item().category, build.value?.slots),
  );
  const otherPiece = useGuidePiece(input.item, input.tiers);
  const otherPieceNote = computed(() =>
    otherPiece.value
      ? t("quality.answer.other_piece", { type: otherPiece.value })
      : "",
  );
  const uniqueNote = computed(() => {
    const target = guideUnique.value;

    if (!target) {
      return "";
    }

    const name = uniqueForTrade(target).name;
    return t(
      input.valued()
        ? "quality.answer.unique_alternative"
        : "quality.answer.unique",
      { name },
    );
  });
  const pieceNote = computed(() => uniqueNote.value || otherPieceNote.value);

  const isGuideBase = computed(
    () =>
      guideBase.value?.toLowerCase() ===
      input.item().info.refName.toLowerCase(),
  );
  const localizedGuideBase = computed(() =>
    guideBase.value ? localizedBaseName(guideBase.value) : "",
  );
  const guideBaseText = computed(() => {
    if (!localizedGuideBase.value || guideUnique.value) {
      return "";
    }

    const tpl = isGuideBase.value
      ? msg.value.compare.guide_base_match
      : msg.value.compare.guide_base_other;
    return tpl.replace("{base}", localizedGuideBase.value);
  });
  const compareTitle = computed(() =>
    t(
      fromGuide.value || guideBase.value || guideUnique.value
        ? "quality.compare.guide_title"
        : "quality.compare.short_title",
    ),
  );

  return {
    guideCoverage,
    guideCoverageTone,
    compareHeaderText,
    compareTitle,
    pieceNote,
    isGuideBase,
    guideBaseText,
  };
}
