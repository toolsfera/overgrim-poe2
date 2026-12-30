import {
  slotRecommendations,
  type SlotRecommendations,
} from "../build-plan/slot-priorities";
import { err, ok, type Result } from "neverthrow";
import { parseBuildPlan } from "../build-plan/parse-build-plan";
import { planStageForLevel } from "../build-plan/plan-stage";
import type { BuildPlan, PlannedGem } from "../build-plan/types";
import { parsePobXml } from "../pob/parse-pob-xml";
import { diffAgainstPlan } from "./diff-plan";
import {
  checkFundamentals,
  sortByPriority,
  type Finding,
} from "./fundamentals";
import { defenceReport, type DefenceRow } from "./gear-report";
import type { FundamentalsRules } from "./rules";
import {
  EQUIPMENT_SLOTS,
  type CharacterSnapshot,
  type SnapshotSkill,
  type SnapshotItem,
} from "./types";
import { activeSwaps, applySwaps, type DoneSwap } from "./gem-swaps";
import { activeWorn, applyWorn, type WornItem } from "./worn-gear";

export interface BuildAnalysis {
  /** Já com as peças trocadas no jogo depois da importação. */
  character: CharacterSnapshot;
  /** As peças como estão no PoB, e as trocas que ainda valem por cima delas. */
  pobItems: SnapshotItem[];
  worn: WornItem[];
  /** As habilidades como estão no PoB, e as trocas de gemas feitas no jogo depois. */
  pobSkills: SnapshotSkill[];
  swaps: DoneSwap[];
  findings: Finding[];
  /** Todas as defesas contra o esperado no nível, inclusive as que já estão boas. */
  defences: DefenceRow[];
  /** Níveis de atraso a partir dos quais uma peça conta como da campanha. */
  levelingGap: number;
  /** O guia comparado, com todas as etapas. */
  plan?: BuildPlan;
  planName?: string;
  /** "Stat Priority" do guia por slot, na etapa do nível do personagem. */
  slots?: SlotRecommendations;
  /** Gemas e suportes do guia na etapa do nível do personagem. */
  guideGems?: PlannedGem[];
}

export type AnalysisError = {
  kind: "parse";
  source: "pob" | "plan";
  detail: string;
};

/**
 * Lê o XML do PoB e, se houver, o `.build.json` do guia, e junta os achados das regras
 * de fundamentos com o diff contra a etapa do guia, em ordem de prioridade.
 */
export function analyzeBuild(
  pobXml: string,
  planJson: string | undefined,
  rules: FundamentalsRules,
  wornGear: readonly WornItem[] = [],
  /** Trocas de gemas marcadas como feitas, e quando o PoB gravou esta build. */
  done: { swaps: readonly DoneSwap[]; savedAt?: number } = { swaps: [] },
): Result<BuildAnalysis, AnalysisError> {
  const parsed = parsePobXml(pobXml);

  if (parsed.isErr()) {
    return err({ kind: "parse", source: "pob", detail: parsed.error });
  }

  const pobItems = parsed.value.items;
  const order = (item: WornItem) => EQUIPMENT_SLOTS.indexOf(item.item.slot);
  const worn = activeWorn(wornGear, pobItems).sort(
    (left, right) => order(left) - order(right),
  );
  const pobSkills = parsed.value.skills;
  const swaps = activeSwaps(done.swaps, pobSkills, done.savedAt);
  const character = applySwaps(applyWorn(parsed.value, worn), swaps);

  let planFindings: Finding[] = [];
  let guide: BuildPlan | undefined;
  let planName: string | undefined;
  let slots: SlotRecommendations | undefined;
  let guideGems: PlannedGem[] | undefined;

  if (planJson !== undefined) {
    const plan = parseBuildPlan(planJson);

    if (plan.isErr()) {
      const error = plan.error;
      const detail =
        error.kind === "invalid-json"
          ? error.message
          : `${error.path}: ${error.expected}`;
      return err({ kind: "parse", source: "plan", detail });
    }

    planFindings = diffAgainstPlan(character, plan.value);
    guide = plan.value;
    planName = plan.value.name;
    slots = slotRecommendations(plan.value, character.level);
    guideGems = planStageForLevel(plan.value, character.level).gems;
  }

  return ok({
    character,
    pobItems,
    worn,
    pobSkills,
    swaps,
    findings: sortByPriority([
      ...checkFundamentals(character, rules),
      ...planFindings,
    ]),
    defences: defenceReport(character, rules),
    levelingGap: rules.slots.levelingItemGap,
    plan: guide,
    planName,
    slots,
    guideGems,
  });
}
