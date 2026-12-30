import { computed, type Ref } from "vue";
import { useExtI18n } from "../i18n";
import type { SwapMark } from "./gem-swaps-store";
import {
  useGemLine,
  type GemCard,
  type GemLine,
  type GemStepView,
} from "./use-gem-line";

export type GemInfo = Pick<
  GemCard,
  "name" | "icon" | "description" | "groups" | "tier" | "cutName"
>;

/** Uma coisa a fazer: a troca, de que habilidade ela é e quanto ela pesa na fila. */
export interface GemQueueRow {
  key: string;
  skill: Pick<GemCard, "name" | "icon" | "skillId" | "ref">;
  line: GemLine;
  /** A gema que se procura; quando nada entra, a que sai. */
  gem: GemInfo;
  /** De que gema bruta ela vem; `none`, quando nada entra. */
  uncut: "skill" | "support" | "none";
  mark?: SwapMark;
  score: number;
}

const ACTION_WEIGHT: Record<GemStepView["kind"], number> = {
  add: 3,
  swap: 2,
  upgrade: 1,
  remove: 0,
};

/** O que não faz nada hoje vem primeiro; o que o jogo nem deixa ligar, por último. */
const scoreOf = (step: GemStepView) =>
  (step.incompatibleGuide ? -1000 : 0) +
  (step.useless ? 1000 : 0) +
  (step.gain ? step.gain.share + step.gain.life : 0) +
  ACTION_WEIGHT[step.kind] * 0.01;

/** Todas as trocas numa fila só, da que mais vale à que menos vale. */
export function useGemQueue(todo: Readonly<Ref<readonly GemCard[]>>) {
  const { t } = useExtI18n();
  const { lineOf } = useGemLine();

  const stepRows = (card: GemCard): GemQueueRow[] =>
    card.steps.map((step) => ({
      key: `${card.key}:${step.take?.ref ?? ""}>${step.put?.ref ?? ""}`,
      skill: card,
      line: lineOf(step),
      gem: step.put ?? step.take!,
      uncut: step.put ? "support" : "none",
      mark: step.mark,
      score: scoreOf(step),
    }));

  /** A habilidade que falta entra na fila como uma gema só, na frente de tudo. */
  const missingRow = (card: GemCard): GemQueueRow => ({
    key: `miss-${card.key}`,
    skill: card,
    line: {
      name: t("build_checker.gems.cut.missing_tag"),
      icon: card.icon,
      why: t("build_checker.gems.get_skill"),
      flags: [],
    },
    gem: card,
    uncut: "skill",
    score: Number.POSITIVE_INFINITY,
  });

  return computed(() =>
    todo.value
      .flatMap((card) => (card.missing ? [missingRow(card)] : stepRows(card)))
      .sort((left, right) => right.score - left.score),
  );
}

/** As linhas debaixo da habilidade delas, sem mudar a ordem: a primeira troca continua no alto. */
export function bySkill(rows: readonly GemQueueRow[]) {
  const groups = new Map<GemQueueRow["skill"], GemQueueRow[]>();

  for (const row of rows) {
    groups.set(row.skill, [...(groups.get(row.skill) ?? []), row]);
  }

  return [...groups].map(([skill, list]) => ({
    key: list[0].key,
    skill,
    rows: list,
  }));
}
