<template>
  <div class="ext-workshop">
    <!-- A resposta curta primeiro: vale mexer nesta peça? -->
    <AppDetailHeader
      :image="icon"
      :title="slotName ?? candidate.name"
      :note="slotName ? candidate.name : undefined"
    >
      <template #actions>
        <AppButton
          icon="buy"
          variant="cta"
          :label="t('build_checker.gear.buy')"
          :hint="t('build_checker.gear.buy_hint')"
          @click="
            openTradeDialog({
              kind: 'slot',
              category: candidate.category as ItemCategory,
              title: slotName ?? candidate.name,
            })
          "
        />
        <AppButton
          v-if="openWidget && candidate.diagnosis?.base"
          icon="list"
          :label="t('upgrade.workshop.see_mods')"
          :hint="t('reference.bases.mods_hint')"
          @click="openMods"
        />
      </template>
    </AppDetailHeader>
    <div class="ext-part ext-workshop__verdict">
      <p>
        <strong v-if="state" :data-tone="state.tone"
          >{{ t(`build_checker.gear.state.${state.gear}`) }}.</strong
        >
        {{ t(`upgrade.workshop.verdict.${verdict}`, { useful, total }) }}
      </p>
    </div>

    <WorkshopDiagnosis :diagnosis="diagnosis" :build="build" />

    <WorkshopPlan :candidate-id="candidate.id" :steps="steps" :skip="skip" />

    <div class="ext-part">
      <!-- Todos os métodos, como no Craft of Exile: riscado = não funciona agora. -->
      <AppCollapsible :label="t('upgrade.workshop.options')">
        <p class="ext-workshop__muted">
          {{ t("upgrade.workshop.options_hint") }}
        </p>
        <ul class="ext-workshop__options">
          <li
            v-for="option in options"
            :key="option.id"
            :data-blocked="option.blocked"
            :data-plan="option.plan"
            :title="option.title"
          >
            <img v-if="option.icon" :src="option.icon" alt="" />
            <span>{{ option.name }}</span>
          </li>
        </ul>
      </AppCollapsible>

      <AppCollapsible
        v-if="socketItem"
        :label="pricingMsg.workshop_runes_title"
        class="ext-workshop__runes"
      >
        <SocketSimulator :item="socketItem" />
      </AppCollapsible>

      <ContextualAi
        topic="workshop"
        :context="aiContext"
        :subject="candidate.name"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { parseClipboard, type ItemCategory } from "@/parser";
import type { BuildAnalysis } from "../../core/build-checker/analyze-build";
import type { Diagnosis } from "../../core/crafting/item-diagnosis";
import { workshopVerdict } from "../../core/crafting/workshop-verdict";
import ContextualAi from "../ai/ContextualAi.vue";
import { useOpenWidget } from "../composables/use-open-widget";
import {
  modsByBaseState,
  showBaseInModsByBase,
} from "../crafting/mods-by-base-store";
import { useExtI18n } from "../i18n";
import { usePricingMessages } from "../pricing/pricing-messages";
import SocketSimulator from "../pricing/SocketSimulator.vue";
import { openTradeDialog } from "../trade/trade-store";
import type { UpgradeCandidate } from "./upgrade-candidates";
import { useCraftOptions } from "./item-workshop-panel/use-craft-options";
import { useWorkshopSteps } from "./workshop-steps";
import WorkshopDiagnosis from "./item-workshop-panel/WorkshopDiagnosis.vue";
import WorkshopPlan from "./item-workshop-panel/WorkshopPlan.vue";
import {
  equippedForCategory,
  guidePrioritiesFor,
} from "../../adapters/ee2-item/item-slot";
import { AppButton, AppCollapsible, AppDetailHeader } from "../components";

type StateView = {
  gear: "replace" | "improve" | "good";
  tone: "bad" | "warn" | "good";
};

const props = defineProps<{
  candidate: UpgradeCandidate;
  diagnosis: Diagnosis;
  build: BuildAnalysis | null;
  icon?: string;
  /** Lugar do equipamento, quando a peça é a vestida. */
  slotName?: string;
  /** O Verificador já disse que esta peça vestida pede troca. */
  behind?: boolean;
}>();

const { t } = useExtI18n();
const pricingMsg = usePricingMessages();
const openWidget = useOpenWidget();
const socketItem = computed(() => {
  if (!props.candidate.rawText) {
    return null;
  }

  const parsed = parseClipboard(props.candidate.rawText);

  if (!parsed.isOk()) {
    return null;
  }

  return (parsed.value.augmentSockets?.augments.length ?? 0) > 0
    ? parsed.value
    : null;
});

const useful = computed(
  () => props.diagnosis.mods.filter((mod) => mod.reasons.length).length,
);
const total = computed(() => props.diagnosis.mods.length);
const verdict = computed(() => {
  if (!props.candidate.diagnosis) {
    return "unknown";
  }

  const own = workshopVerdict(
    props.candidate.diagnosis,
    props.diagnosis,
    props.build !== null,
  );
  // O Verificador manda trocar: aqui não pode dizer para gastar moeda nela.
  return props.behind && (own === "improve" || own === "done") ? "behind" : own;
});
/** A resposta foi trocar a peça: os passos ficam para quem ainda quiser insistir nela. */
const skip = computed(
  () => verdict.value === "replace" || verdict.value === "behind",
);
/** O veredito com o nome e a cor que o Verificador usa. */
const STATES = {
  replace: { gear: "replace", tone: "bad" },
  behind: { gear: "replace", tone: "bad" },
  improve: { gear: "improve", tone: "warn" },
  start: { gear: "improve", tone: "warn" },
  done: { gear: "good", tone: "good" },
} as const;
const state = computed(
  () => (STATES as Partial<Record<string, StateView>>)[verdict.value],
);

function openMods() {
  const base = props.candidate.diagnosis?.base;

  if (!base) {
    return;
  }

  showBaseInModsByBase(base);

  if (props.candidate.level) {
    modsByBaseState.itemLevel = props.candidate.level;
  }

  openWidget?.("ext-mods-by-base");
}

const { reasonText, stepOf } = useWorkshopSteps();

const options = useCraftOptions(
  () => props.candidate,
  () => props.diagnosis,
);

const steps = computed(() => [
  ...props.diagnosis.advice.map((advice, index) => stepOf(advice, index)),
  ...props.diagnosis.later.map((advice, index) => stepOf(advice, index, true)),
]);

const aiContext = computed(() => ({
  item: {
    name: props.candidate.name,
    base: props.candidate.base,
    category: props.candidate.category,
    itemLevel: props.candidate.level,
    rarity: props.candidate.diagnosis?.rarity,
    corrupted: props.candidate.diagnosis?.corrupted,
    mods: props.diagnosis.mods.map((mod) => ({
      text: mod.label,
      side: mod.gen,
      tier: mod.rank,
      bestTierAtItemLevel: mod.bestRankAtLevel,
      fractured: mod.fractured,
      desecrated: mod.desecrated,
      helpsBuild: mod.reasons.map(reasonText),
    })),
  },
  affixes: {
    prefixes: props.diagnosis.prefixes,
    suffixes: props.diagnosis.suffixes,
  },
  buildGapsNotCovered: props.diagnosis.missing.map(reasonText),
  ruleBasedPlan: steps.value.map((step) => ({
    text: step.text,
    options: step.picks.map((pick) => `${pick.name}: ${pick.detail ?? ""}`),
    omens: step.omens.map((omen) => omen.name),
    later: step.later,
  })),
  equippedInSameSlot: props.build
    ? equippedForCategory(props.candidate.category, props.build.character)
    : [],
  build: props.build
    ? {
        character: props.build.character,
        guide: props.build.planName,
        guidePriorities: guidePrioritiesFor(
          props.candidate.category,
          props.build.slots,
        ).map((priority) => `${priority.rank}. ${priority.text}`),
        findings: props.build.findings,
      }
    : null,
}));
</script>

<style src="./item-workshop-panel/item-workshop.css" scoped></style>
<style scoped>
.ext-workshop {
  align-content: start;
}
.ext-workshop__verdict {
  padding-top: 0;
  font-size: var(--ext-text-lg);
}
.ext-workshop__verdict strong {
  font-weight: 600;
}
.ext-workshop__verdict [data-tone="bad"] {
  color: var(--ext-verdict-skip);
}
.ext-workshop__verdict [data-tone="warn"] {
  color: var(--ext-verdict-caution);
}
.ext-workshop__verdict [data-tone="good"] {
  color: var(--ext-verdict-run);
}
.ext-workshop__options {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ext-space-2);
  margin: 0 0 var(--ext-space-3);
  padding: 0;
  list-style: none;
}
.ext-workshop__options > li {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-2);
  padding: var(--ext-pad-chip);
  border: 1px solid var(--ext-line);
  border-radius: 4px;
  color: var(--ext-ink);
  font-size: 0.8125rem;
  cursor: help;
}
.ext-workshop__options img {
  width: 1.25rem;
  height: 1.25rem;
  object-fit: contain;
}
.ext-workshop__options > li[data-plan="true"] {
  border-color: var(--ext-gold);
}
.ext-workshop__options > li[data-blocked="true"] {
  color: var(--ext-muted);
  text-decoration: line-through;
  text-decoration-color: var(--ext-verdict-skip);
}
.ext-workshop__options > li[data-blocked="true"] img {
  opacity: 0.45;
  filter: grayscale(0.6);
}
</style>
