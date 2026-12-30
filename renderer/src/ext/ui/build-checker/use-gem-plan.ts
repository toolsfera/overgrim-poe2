import { computed } from "vue";
import type { Finding } from "../../core/build-checker/fundamentals";
import {
  gemSteps,
  socketOrb,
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
  gemIcon,
  genericGemIcon,
  localGemDescription,
  localGemName,
} from "../../adapters/ee2-data/gem-text";
import { itemIcon, localItemName } from "../../adapters/ee2-data/crafting-text";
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
  const byName = computed(
    () => new Map(source.gems.map((gem) => [gem.name, gem])),
  );
  const capacity = computed(() =>
    supportCapacity(source.character, byName.value),
  );

  /** Um nível a menos some na próxima pedra: só avisa de dois para cima. */
  const LEVEL_GAP = 2;
  const low = computed(() =>
    source.findings.filter(
      (finding) =>
        finding.kind === "skill-gem-low" &&
        Number(finding.params.expected) - Number(finding.params.level) >=
          LEVEL_GAP,
    ),
  );
  const lowGems = computed(() =>
    low.value.map((finding) => {
      const ref = String(finding.params.gem).split(": ")[0];
      return {
        ref,
        name: localGemName(ref),
        icon: gemIcon(ref) ?? uncut.value.skill,
        now: Number(finding.params.level),
      };
    }),
  );
  const lowExpected = computed(() =>
    Math.max(0, ...low.value.map((finding) => Number(finding.params.expected))),
  );

  /** Uma gema com o que se precisa para achar ou cortar: o nível da bruta e, na dica, o grupo. */
  function gemView(ref: string, support: boolean) {
    const gem = byName.value.get(ref);
    const cutRef = gemToCut(ref);
    return {
      ref,
      name: localGemName(ref),
      cutName: localGemName(cutRef),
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

  function socketView(socket: number) {
    const orb = socketOrb(socket);
    return {
      number: socket,
      name: orb ? localItemName(orb) : "",
      icon: orb ? itemIcon(orb) : undefined,
    };
  }

  function stepView(step: GemStep, skillRef?: string) {
    const putGem = step.put ? byName.value.get(step.put) : undefined;
    const takeGem = step.take ? byName.value.get(step.take) : undefined;
    return {
      kind: step.kind,
      useless: step.useless,
      /** O encaixe que falta abrir e o orbe que abre. */
      socket: step.socket ? socketView(step.socket) : undefined,
      incompatibleGuide: guideIncompatibility(skillRef, step.put, byName.value),
      role: stepRole(step, putGem, takeGem),
      attrAlert: attributeOverflow(
        step.take,
        step.put,
        capacity.value,
        byName.value,
      ),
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
            linked: hint.used.length,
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
            .map((name) => gemView(name, true)),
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
        { missing: skill.supports, misfits: [], extra: [], linked: 0 },
        familyOf,
      ).map((step) => stepView(step, gemToCut(skill.name))),
      keep: [] as ReturnType<typeof gemView>[],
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
          .sort((left, right) => worth(right.gain) - worth(left.gain));
        const total = steps.reduce((sum, { gain }) => sum + worth(gain), 0);
        return { ...card, steps, total };
      })
      .sort(
        (left, right) =>
          (measured.value ? right.total - left.total : 0) ||
          right.weight - left.weight,
      )
      .map((card, index) => ({
        ...card,
        // Sem o PoB não há como dizer qual pesa mais: nenhuma se destaca nem recua.
        urgency: !measured.value
          ? undefined
          : card.total < WORTH_SAYING
            ? ("calm" as const)
            : index < URGENT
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

export type GemPlan = ReturnType<typeof useGemPlan>;
export type GemCard =
  | GemPlan["todo"]["value"][number]
  | GemPlan["rest"]["value"][number]["cards"][number];
