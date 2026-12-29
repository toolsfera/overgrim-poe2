import { computed } from "vue";
import type { Finding } from "../../core/build-checker/fundamentals";
import {
  gemSteps,
  stepsWeight,
  type GemStep,
} from "../../core/build-checker/gem-steps";
import {
  attributeOverflow,
  guideIncompatibility,
  stepRole,
  supportCapacity,
} from "../../core/build-checker/gem-overlay";
import {
  guideSkillsMissing,
  skillSupportHints,
} from "../../core/build-checker/guide-hints";
import type { CharacterSnapshot } from "../../core/build-checker/types";
import type { PlannedGem } from "../../core/build-plan/types";
import { gemAttribute, gemToCut, type Gem } from "../../core/reference/gems";
import {
  englishGemName,
  gemIcon,
  genericGemIcon,
  localGemDescription,
  localGemName,
} from "../../adapters/ee2-data/gem-text";
import { useExtI18n } from "../i18n";
import { useGemCut } from "../reference/gem-cut";
import { isOutsideAccepted } from "./accepted-outside-store";
import type { SwapMark } from "./gem-swaps-store";
import { useSwapGains, type SwapGain } from "./use-swap-gains";

interface GemPlanSource {
  character: CharacterSnapshot;
  findings: Finding[];
  gems: Gem[];
  /** Gemas do guia na etapa do nível; sem guia, nada é comparado. */
  guideGems?: PlannedGem[];
}

/** Quantas habilidades ficam em destaque, e o ganho, em %, abaixo do qual a troca pode esperar. */
const URGENT = 3;
const WORTH_SAYING = 3;

/**
 * As habilidades contra o guia, prontas para mostrar: o que fazer, em ordem, e o que já está bom.
 * A aba Gemas do verificador e a lista fixa na tela usam a mesma conta. `source` é reativo.
 */
export function useGemPlan(source: Readonly<GemPlanSource>) {
  const { t } = useExtI18n();
  const { cutText, groups } = useGemCut();

  const uncut = computed(() => ({
    skill: genericGemIcon(false),
    support: genericGemIcon(true),
  }));
  const byName = computed(() => new Map(source.gems.map((g) => [g.name, g])));
  const capacity = computed(() =>
    supportCapacity(source.character, byName.value),
  );

  /** Um nível a menos some na próxima pedra: só avisa de dois para cima. */
  const LEVEL_GAP = 2;
  const low = computed(() =>
    source.findings.filter(
      (f) =>
        f.kind === "skill-gem-low" &&
        Number(f.params.expected) - Number(f.params.level) >= LEVEL_GAP,
    ),
  );
  const lowGems = computed(() =>
    low.value.map((f) => {
      const ref = String(f.params.gem).split(": ")[0];
      return {
        ref,
        name: localGemName(ref),
        icon: gemIcon(ref) ?? uncut.value.skill,
        now: Number(f.params.level),
      };
    }),
  );
  const lowExpected = computed(() =>
    Math.max(0, ...low.value.map((f) => Number(f.params.expected))),
  );

  /** Uma gema com o que se precisa para achar ou cortar: o nível da bruta e, na dica, o grupo. */
  function gemView(ref: string, support: boolean) {
    const gem = byName.value.get(ref);
    const cutRef = gemToCut(ref);
    return {
      ref,
      name: localGemName(ref),
      cutName: localGemName(cutRef),
      english: englishGemName(ref),
      icon: gemIcon(ref) ?? genericGemIcon(support),
      attribute: gem ? gemAttribute(gem) : null,
      description: localGemDescription(ref) ?? gem?.description ?? undefined,
      tier: gem?.tier ?? 0,
      groups: gem ? groups(gem) : "",
      cut: gem?.tier
        ? {
            level: t("build_checker.gems.cut_level", [gem.tier]),
            hint: cutText(gem),
          }
        : undefined,
    };
  }
  const REASONS: Record<GemStep["kind"], string> = {
    add: "",
    swap: "",
    upgrade: "",
    remove: "unused",
  };
  function stepView(step: GemStep, skillRef?: string) {
    const reason = step.useless ? "useless" : REASONS[step.kind];
    const putGem = step.put ? byName.value.get(step.put) : undefined;
    const takeGem = step.take ? byName.value.get(step.take) : undefined;
    return {
      kind: step.kind,
      useless: step.useless,
      incompatibleGuide: guideIncompatibility(skillRef, step.put, byName.value),
      role: stepRole(step, putGem, takeGem),
      attrAlert: attributeOverflow(
        step.take,
        step.put,
        capacity.value,
        byName.value,
      ),
      action: t(`build_checker.gems.action.${step.kind}`),
      reason: reason && t(`build_checker.gems.reason.${reason}`),
      put: step.put ? gemView(step.put, true) : undefined,
      take: step.take ? gemView(step.take, true) : undefined,
      gain: undefined as SwapGain | undefined,
      /** O que marcar em "Já troquei"; na habilidade que falta não há troca. */
      mark: undefined as SwapMark | undefined,
    };
  }
  const familyOf = (name: string) => byName.value.get(name)?.family;

  const owned = computed(() =>
    skillSupportHints(source.character, source.gems, source.guideGems).map(
      (hint, index) => {
        const { guide } = hint;
        const steps = gemSteps(
          {
            missing: guide?.missing ?? [],
            misfits: hint.misfits,
            extra: guide?.inGuide ? guide.extra : [],
          },
          familyOf,
        );
        const leaving = new Set(steps.map((step) => step.take));
        return {
          key: `${index}-${hint.skill.name}`,
          skillId: hint.gemId,
          fromItem: Boolean(hint.fromItem),
          ...gemView(hint.skill.name, false),
          missing: false,
          becomes: "",
          outside: guide !== undefined && !guide.inGuide,
          weight: stepsWeight(steps),
          count: guide?.inGuide
            ? t("build_checker.gems.count", {
                have: guide.planned - guide.missing.length,
                total: guide.planned,
              })
            : "",
          steps: steps.map((step) => stepView(step, hint.skill.name)),
          keep: hint.used
            .filter((name) => !leaving.has(name))
            .map((name) => localGemName(name)),
        };
      },
    ),
  );

  /** Habilidades que o guia usa nesta etapa e o personagem não tem. */
  const absent = computed(() =>
    (source.guideGems
      ? guideSkillsMissing(source.character, source.guideGems)
      : []
    ).map((skill) => ({
      key: `missing-${skill.name}`,
      skillId: "",
      fromItem: false,
      // O guia diz "Espectro"; na lista do jogo quem procura isso não acha.
      ...gemView(gemToCut(skill.name), false),
      becomes:
        gemToCut(skill.name) === skill.name
          ? ""
          : t(`build_checker.gems.becomes.${skill.name}`, [
              localGemName(skill.name),
            ]),
      missing: true,
      urgency: "urgent" as const,
      count: "",
      steps: gemSteps(
        { missing: skill.supports, misfits: [], extra: [] },
        familyOf,
      ).map((step) => stepView(step, gemToCut(skill.name))),
      keep: [] as string[],
    })),
  );

  const pending = computed(() =>
    owned.value.filter((card) => card.steps.length && !card.outside),
  );
  type Card = (typeof owned.value)[number];
  const swapOf = (card: Card, step: Card["steps"][number]) => ({
    skill: card.skillId,
    take: step.take?.ref,
    put: step.put?.ref,
  });
  const { measured, gainOf } = useSwapGains(() =>
    pending.value.flatMap((card) =>
      card.steps.map((step) => swapOf(card, step)),
    ),
  );
  /** O que a troca rende na régua da build inteira. */
  const worth = (gain?: SwapGain) => (gain ? gain.share + gain.life : 0);
  /**
   * Primeiro a habilidade que falta; depois, a que mais rende pelo PoB. Sem ele, a que muda mais
   * coisa.
   */
  const todo = computed(() => [
    ...absent.value,
    ...pending.value
      .map((card) => {
        const steps = card.steps
          .map((step) => ({
            ...step,
            gain: gainOf(swapOf(card, step)),
            mark: swapOf(card, step),
          }))
          .sort((a, b) => worth(b.gain) - worth(a.gain));
        const total = steps.reduce((sum, { gain }) => sum + worth(gain), 0);
        return { ...card, steps, total };
      })
      .sort(
        (a, b) =>
          (measured.value ? b.total - a.total : 0) || b.weight - a.weight,
      )
      .map((card, at) => ({
        ...card,
        // Sem o PoB não há como dizer qual pesa mais: nenhuma se destaca nem recua.
        urgency: !measured.value
          ? undefined
          : card.total < WORTH_SAYING
            ? ("calm" as const)
            : at < URGENT
              ? ("urgent" as const)
              : undefined,
      })),
  ]);
  const rest = computed(() =>
    [
      {
        id: "outside_title",
        cards: owned.value.filter((card) => card.outside),
      },
      {
        id: "good",
        cards: owned.value.filter(
          (card) => !card.steps.length && !card.outside,
        ),
      },
    ].filter((group) => group.cards.length),
  );

  /** Fora do guia e ainda sem o "Aceitar e manter". */
  const outsideCards = computed(() =>
    owned.value.filter(
      (card) =>
        card.outside && card.skillId && !isOutsideAccepted(card.skillId),
    ),
  );

  return { uncut, lowGems, lowExpected, capacity, todo, outsideCards, rest };
}
