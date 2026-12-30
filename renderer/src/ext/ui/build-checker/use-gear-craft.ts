import { computed, type Ref } from "vue";
import type { GearRow } from "../../core/build-checker/gear-report";
import { workshopVerdict } from "../../core/crafting/workshop-verdict";
import { useExtI18n } from "../i18n";
import { useDiagnosis } from "../upgrade/use-diagnosis";
import { useWorkshopSteps } from "../upgrade/workshop-steps";
import { useWornCandidates } from "../upgrade/worn-candidates";

export interface GearCraft {
  verdict: string;
  step?: { icon?: string; text: string; list: string[] };
}

/** A peça vestida neste lugar e o que a Oficina diz dela. */
export function useGearCraft(row: Readonly<Ref<GearRow>>) {
  const { t } = useExtI18n();
  const candidates = useWornCandidates();
  const diagnose = useDiagnosis();
  const { stepOf } = useWorkshopSteps();
  const worn = computed(
    () =>
      candidates.value.find(({ slot }) => slot === row.value.slot)?.candidate,
  );
  /** Vale craftar a que já visto? A mesma resposta da Oficina, com o primeiro passo. */
  const craft = computed((): GearCraft => {
    const diagnosis = diagnose(worn.value);

    if (!diagnosis || !worn.value?.diagnosis) {
      return { verdict: t("build_checker.gear.craft_none") };
    }

    const own = workshopVerdict(worn.value.diagnosis, diagnosis, true);
    const behind = row.value.gear === "replace";
    const verdict =
      behind && (own === "improve" || own === "done") ? "behind" : own;
    const worth = verdict === "improve" || verdict === "start";
    return {
      verdict: t(`upgrade.workshop.verdict.${verdict}`, {
        useful: diagnosis.mods.filter((mod) => mod.reasons.length).length,
        total: diagnosis.mods.length,
      }),
      step:
        worth && diagnosis.advice.length
          ? stepOf(diagnosis.advice[0], 0)
          : undefined,
    };
  });

  return { worn, craft };
}
