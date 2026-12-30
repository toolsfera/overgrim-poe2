import { computed, type Ref } from "vue";
import type { ParsedItem } from "@/parser";
import { diagnosisItemOf } from "../../../adapters/ee2-item/diagnosis-input";
import type { BuildForFit } from "../../../core/build-checker/build-fit";
import {
  worthCrafting,
  type ItemAnswerInput,
} from "../../../core/crafting/item-answer";
import {
  diagnoseItem,
  type DiagnosisCatalog,
} from "../../../core/crafting/item-diagnosis";
import { useExtI18n } from "../../i18n";
import { useWorkshopSteps } from "../../upgrade/workshop-steps";

const RARE_AFFIXES = 3;

/** O diagnóstico de craft da peça e os afixos que ainda cabem nela. */
export function useQualityDiagnosis(input: {
  item: () => ParsedItem;
  catalog: Readonly<Ref<DiagnosisCatalog>>;
  fitBuild: Readonly<Ref<BuildForFit | null>>;
}) {
  const { t } = useExtI18n();
  const diagnosis = computed(() =>
    diagnoseItem(
      diagnosisItemOf(input.item(), input.catalog.value.tiers),
      input.fitBuild.value,
      input.catalog.value,
    ),
  );
  /** Afixos livres para um raro (normal e mágico contam como raro depois do Regal). */
  const openAffixes = computed(() => {
    const { prefixes, suffixes } = diagnosis.value;
    return {
      prefixes: Math.max(0, RARE_AFFIXES - prefixes.used),
      suffixes: Math.max(0, RARE_AFFIXES - suffixes.used),
    };
  });
  const moreSteps = computed(
    () => diagnosis.value.advice.length + diagnosis.value.later.length - 1,
  );
  const openSlots = computed(() => {
    const { prefixes, suffixes } = diagnosis.value;

    if (!prefixes.max) {
      return "";
    }

    const prefix = prefixes.max - prefixes.used;
    const suffix = suffixes.max - suffixes.used;

    if (!prefix && !suffix) {
      return t("quality.slots_full");
    }

    return t("quality.slots_open", { prefix, suffix });
  });
  return { diagnosis, openAffixes, moreSteps, openSlots };
}

/** O próximo orbe a gastar na peça, quando ela ainda vale o gasto. */
export function useQualityNext(input: {
  item: () => ParsedItem;
  valued: Readonly<Ref<boolean>>;
  diagnosis: ReturnType<typeof useQualityDiagnosis>["diagnosis"];
  answerInput: Readonly<Ref<ItemAnswerInput>>;
  fitBuild: Readonly<Ref<BuildForFit | null>>;
  groups: Readonly<Ref<ReadonlyArray<{ id: string }>>>;
}) {
  const { t } = useExtI18n();
  const { stepOf } = useWorkshopSteps();
  const { diagnosis } = input;
  const next = computed(() => {
    if (
      !input.valued.value ||
      input.item().isCorrupted ||
      input.item().isUnmodifiable ||
      !worthCrafting(input.answerInput.value)
    ) {
      return undefined;
    }

    const first = diagnosis.value.advice[0];
    return first ? stepOf(first, 0) : undefined;
  });
  /** Os mods a remover já estão na lista de cima: aqui basta dizer quantos são. */
  const removesUseless = computed(
    () =>
      diagnosis.value.advice[0]?.kind === "annul" &&
      !!input.fitBuild.value &&
      !input.groups.value.some((group) => group.id === "maybe"),
  );
  const nextText = computed(() =>
    removesUseless.value && next.value
      ? t(
          "quality.next_annul",
          { n: next.value.list.length, total: diagnosis.value.mods.length },
          next.value.list.length,
        )
      : next.value?.text,
  );
  return { next, removesUseless, nextText };
}
