<template>
  <div class="ext-workshop">
    <!-- A resposta curta primeiro: vale mexer nesta peça? -->
    <section class="ext-workshop__verdict" :data-verdict="verdict">
      <ExtSlot size="3.5rem" :image="icon" icon="armour" />
      <div>
        <div class="ext-workshop__name">
          <h3>{{ slotName ?? candidate.name }}</h3>
          <ExtBadge
            v-if="state"
            :tone="state.tone"
            :label="t(`build_checker.gear.state.${state.gear}`)"
          />
        </div>
        <strong v-if="slotName">{{ candidate.name }}</strong>
        <p>{{ t(`upgrade.workshop.verdict.${verdict}`, { useful, total }) }}</p>
      </div>
      <div class="ext-workshop__verdict-actions">
        <ExtButton
          icon="buy"
          :variant="
            verdict === 'replace' || verdict === 'behind' ? 'primary' : 'ghost'
          "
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
        <ExtButton
          v-if="openWidget && candidate.diagnosis?.base"
          variant="ghost"
          icon="list"
          :label="t('upgrade.workshop.see_mods')"
          :hint="t('reference.bases.mods_hint')"
          @click="openMods"
        />
      </div>
    </section>

    <div class="ext-workshop__cols">
      <section>
        <h4>{{ t("upgrade.workshop.look") }}</h4>
        <!-- Afixos: quantos de cada lado, em pontos (cheio = ocupado). -->
        <div v-if="diagnosis.prefixes.max" class="ext-workshop__affixes">
          <span
            v-for="side in sides"
            :key="side.id"
            class="ext-workshop__affix"
            :title="side.hint"
          >
            {{ side.label }}
            <span class="ext-workshop__pips" aria-hidden="true">
              <i v-for="n in side.max" :key="n" :data-used="n <= side.used" />
            </span>
            <span>{{ side.free }}</span>
          </span>
        </div>
        <ul v-if="diagnosis.mods.length" class="ext-workshop__mods">
          <li
            v-for="(mod, index) in diagnosis.mods"
            :key="index"
            :data-useful="build ? mod.reasons.length > 0 : undefined"
            :title="
              !build
                ? undefined
                : mod.reasons.length
                  ? t('upgrade.workshop.helps', [reasonsText(mod.reasons)])
                  : t('upgrade.workshop.no_help')
            "
          >
            <ExtIcon
              :name="mod.reasons.length ? 'check' : 'minus'"
              v-if="build"
            />
            <span class="ext-workshop__mod-label">{{ mod.label }}</span>
            <ExtBadge
              v-if="mod.rank"
              :label="`T${mod.rank}`"
              :hint="t('upgrade.workshop.tier_hint')"
            />
            <ExtBadge
              v-if="mod.fractured"
              :label="t('crafting.tiers.fractured')"
            />
          </li>
        </ul>
        <p v-else class="ext-workshop__muted">
          {{ t("upgrade.workshop.no_mods") }}
        </p>
      </section>

      <section v-if="build">
        <h4
          :data-lack="missing.length > 0"
          :title="t('build_checker.crit_guide_hint')"
        >
          {{ t("build_checker.crit_guide_missing", [missing.length]) }}
        </h4>
        <ul v-if="missing.length" class="ext-workshop__mods">
          <li v-for="gap in missing" :key="gap.label">
            <ExtIcon name="close" class="ext-workshop__bad" />
            <span class="ext-workshop__mod-label">{{ gap.label }}</span>
            <ExtBadge
              v-if="gap.rank"
              tone="gold"
              icon="star"
              :label="t('crafting.mods.guide', [gap.rank])"
              :hint="t('crafting.mods.guide_hint', [gap.rank])"
            />
          </li>
        </ul>
        <p v-else class="ext-workshop__ok">
          <ExtIcon name="check" />
          {{ t("upgrade.workshop.nothing_missing") }}
        </p>
      </section>
      <p v-else class="ext-workshop__muted">
        {{ t("upgrade.workshop.no_build") }}
      </p>
    </div>

    <component
      :is="skip && steps.length ? ExtFold : 'div'"
      :open="skip ? false : undefined"
      :label="skip ? t('upgrade.workshop.plan_anyway') : undefined"
    >
      <h3 v-if="!skip || !steps.length" class="ext-workshop__title">
        {{ t(skip ? "upgrade.workshop.plan_anyway" : "upgrade.workshop.plan") }}
      </h3>
      <p v-if="!steps.length" class="ext-workshop__muted">
        {{ t("upgrade.workshop.plan_empty") }}
      </p>
      <ol v-else class="ext-workshop__steps">
        <li
          v-for="(step, index) in steps"
          :key="step.key"
          :data-done="progressOf(step.key).done"
          :data-next="index === nextIndex && !skip"
          :data-later="step.later"
          :title="step.later ? t('upgrade.workshop.later_hint') : undefined"
        >
          <ExtSlot size="2.5rem" :image="step.icon" icon="craft" />
          <div class="ext-workshop__step-body">
            <span
              v-if="index === nextIndex && !skip"
              class="ext-workshop__now"
              >{{ t("upgrade.workshop.now") }}</span
            >
            <span v-else-if="step.later" class="ext-workshop__muted">{{
              t("upgrade.workshop.later")
            }}</span>
            <p>{{ step.text }}</p>
            <ul v-if="step.list.length" class="ext-workshop__list">
              <li v-for="line in step.list" :key="line">{{ line }}</li>
            </ul>
            <ExtFold
              v-for="pool in step.pools"
              :key="pool.side"
              class="ext-workshop__pool"
              :data-empty="!pool.useful.length"
              :label="pool.summary"
            >
              <ul v-if="pool.useful.length" class="ext-workshop__list">
                <li v-for="line in pool.useful" :key="line">{{ line }}</li>
              </ul>
            </ExtFold>
            <!-- Essências e presságios que servem no passo, cada um com o carrinho. -->
            <ul
              v-if="step.picks.length || step.omens.length"
              class="ext-workshop__picks"
            >
              <li
                v-for="pick in [...step.picks, ...step.omens]"
                :key="pick.ref"
                :title="pick.detail"
              >
                <img v-if="pick.icon" :src="pick.icon" alt="" />
                <span>
                  {{ pick.name }}
                  <small v-if="pick.covers">{{ pick.covers }}</small>
                </span>
                <BuyButton :item="pick.ref" />
              </li>
            </ul>
          </div>
          <div class="ext-workshop__track">
            <BuyButton v-if="step.buy" :item="step.buy" />
            <template v-if="step.trackable">
              <ExtCheckbox
                :model-value="progressOf(step.key).done"
                @update:model-value="setDone(step.key, $event)"
                >{{ t("upgrade.workshop.step_done") }}</ExtCheckbox
              >
              <!-- O gasto só interessa depois de feito. -->
              <ExtInput
                v-if="progressOf(step.key).done || progressOf(step.key).cost"
                :model-value="progressOf(step.key).cost || ''"
                type="number"
                min="0"
                step="any"
                class="ext-workshop__cost"
                :placeholder="t('upgrade.workshop.cost')"
                :aria-label="t('upgrade.workshop.cost')"
                @change="
                  setCost(step.key, ($event.target as HTMLInputElement).value)
                "
              />
            </template>
          </div>
        </li>
      </ol>
    </component>
    <p v-if="spent" class="ext-workshop__spent">
      {{ t("upgrade.workshop.spent") }}
      <PriceTag :amount="spent" currency="exalted" />
    </p>

    <!-- Todos os métodos, como no Craft of Exile: riscado = não funciona agora. -->
    <ExtFold :label="t('upgrade.workshop.options')">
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
    </ExtFold>

    <ExtFold
      v-if="socketItem"
      :label="pricingMsg.workshop_runes_title"
      class="ext-workshop__runes"
    >
      <SocketSimulator :item="socketItem" />
    </ExtFold>

    <ContextualAi
      topic="workshop"
      :context="aiContext"
      :subject="candidate.name"
    />
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { parseClipboard, type ItemCategory } from "@/parser";
import { useToolStorage } from "../../adapters/host/tool-storage";
import { itemIcon, localItemName } from "../../adapters/ee2-data/crafting-text";
import type { BuildAnalysis } from "../../core/build-checker/analyze-build";
import {
  craftOptions,
  type CraftOptionId,
} from "../../core/crafting/craft-options";
import type { Advice, Diagnosis } from "../../core/crafting/item-diagnosis";
import { workshopVerdict } from "../../core/crafting/workshop-verdict";
import { parseStatPriority } from "../../core/build-plan/stat-priority";
import ContextualAi from "../ai/ContextualAi.vue";
import { useOpenWidget } from "../composables/use-open-widget";
import {
  modsByBaseState,
  showBaseInModsByBase,
} from "../crafting/mods-by-base-store";
import { useExtI18n } from "../i18n";
import { plainPriority, usePriorityLabel } from "../pricing/priority-label";
import PriceTag from "../pricing/PriceTag.vue";
import { usePricingMessages } from "../pricing/pricing-messages";
import SocketSimulator from "../pricing/SocketSimulator.vue";
import BuyButton from "../trade/BuyButton.vue";
import { openTradeDialog } from "../trade/trade-store";
import type { UpgradeCandidate } from "./upgrade-candidates";
import { CURRENCY, OPTION_ITEM, useWorkshopSteps } from "./workshop-steps";
import {
  equippedForCategory,
  guidePrioritiesFor,
} from "../../adapters/ee2-item/item-slot";
import {
  ExtBadge,
  ExtButton,
  ExtCheckbox,
  ExtFold,
  ExtIcon,
  ExtInput,
  ExtSlot,
} from "../components";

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
const priorityLabel = usePriorityLabel();
const socketItem = computed(() => {
  if (!props.candidate.rawText) return null;
  const parsed = parseClipboard(props.candidate.rawText);
  if (!parsed.isOk()) return null;
  return (parsed.value.augmentSockets?.augments.length ?? 0) > 0
    ? parsed.value
    : null;
});

const useful = computed(
  () => props.diagnosis.mods.filter((mod) => mod.reasons.length).length,
);
const total = computed(() => props.diagnosis.mods.length);
const verdict = computed(() => {
  if (!props.candidate.diagnosis) return "unknown";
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
/** O que falta, dito pelo nome do mod: "prioridade 2 do guia" sozinho não ajuda ninguém. */
const missing = computed(() =>
  props.diagnosis.missing.map((gap) =>
    gap.kind === "priority"
      ? {
          rank: gap.rank,
          label: plainPriority(
            priorityLabel(parseStatPriority(gap.rank, gap.text)),
          ),
        }
      : { rank: undefined, label: reasonText(gap) },
  ),
);
function openMods() {
  const base = props.candidate.diagnosis?.base;
  if (!base) return;
  showBaseInModsByBase(base);
  if (props.candidate.level) modsByBaseState.itemLevel = props.candidate.level;
  openWidget?.("ext-mods-by-base");
}

const sides = computed(() =>
  (["prefix", "suffix"] as const).map((id) => {
    const side = props.diagnosis[id === "prefix" ? "prefixes" : "suffixes"];
    const free = Math.max(0, side.max - side.used);
    const label = t(
      `upgrade.workshop.${id === "prefix" ? "prefixes" : "suffixes"}`,
    );
    return {
      id,
      label,
      ...side,
      free: free
        ? t("upgrade.workshop.free", { n: free }, free)
        : t("upgrade.workshop.full"),
      hint: `${label}: ${side.used} / ${side.max}`,
    };
  }),
);

const { reasonText, reasonsText, stepOf } = useWorkshopSteps();

const NAMED_OPTIONS = new Set<CraftOptionId>([
  "essence",
  "desecrate",
  "temple",
]);
/** Passo do plano → método da lista, para destacar o que já está no plano. */
const PLAN_OPTION: Partial<Record<Advice["kind"], CraftOptionId>> = {
  "make-magic": "transmute",
  "essence": "essence",
  "regal": "regal",
  "fracture": "fracture",
  "exalt": "exalted",
  "desecrate": "desecrate",
  "annul": "annul",
  "quality": "quality",
  "socket": "socket",
  "vaal": "vaal",
};

const options = computed(() => {
  const item = props.candidate.diagnosis;
  if (!item) return [];
  const planned = new Set(
    props.diagnosis.advice.flatMap((advice) => {
      const id = PLAN_OPTION[advice.kind];
      return id ? [id] : [];
    }),
  );
  return craftOptions(item).map(({ id, block }) => {
    const source =
      id === "quality" && item.qualityClass
        ? CURRENCY[item.qualityClass]
        : OPTION_ITEM[id];
    const plan = !block && planned.has(id);
    return {
      id,
      blocked: Boolean(block),
      plan,
      icon: itemIcon(source),
      name: NAMED_OPTIONS.has(id)
        ? t(`upgrade.workshop.option_names.${id}`)
        : localItemName(source),
      title: block
        ? t(`upgrade.workshop.block.${block}`)
        : t(
            plan
              ? "upgrade.workshop.option_plan"
              : "upgrade.workshop.option_ok",
          ),
    };
  });
});

const steps = computed(() => [
  ...props.diagnosis.advice.map((advice, index) => stepOf(advice, index)),
  ...props.diagnosis.later.map((advice, index) => stepOf(advice, index, true)),
]);

type Progress = Record<string, Record<string, { done: boolean; cost: number }>>;
const progress = useToolStorage<Progress>("workshop-progress", {});
const progressOf = (key: string) =>
  progress.value?.[props.candidate.id]?.[key] ?? { done: false, cost: 0 };
function update(key: string, patch: Partial<{ done: boolean; cost: number }>) {
  const all = { ...(progress.value ?? {}) };
  const entry = { ...(all[props.candidate.id] ?? {}) };
  entry[key] = { ...progressOf(key), ...patch };
  all[props.candidate.id] = entry;
  progress.value = all;
}
const setDone = (key: string, done: boolean) => update(key, { done });
function setCost(key: string, raw: string) {
  const cost = Number(raw);
  update(key, { cost: Number.isFinite(cost) && cost > 0 ? cost : 0 });
}
const nextIndex = computed(() =>
  steps.value.findIndex((step) => step.trackable && !progressOf(step.key).done),
);
const spent = computed(() =>
  Object.values(progress.value?.[props.candidate.id] ?? {}).reduce(
    (sum, entry) => sum + (entry.cost || 0),
    0,
  ),
);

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
        ).map((p) => `${p.rank}. ${p.text}`),
        findings: props.build.findings,
      }
    : null,
}));
</script>

<style scoped>
.ext-workshop {
  display: grid;
  gap: var(--ext-space-4);
}
.ext-workshop__verdict {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-4);
  padding: var(--ext-pad-box);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-workshop__verdict > div:nth-child(2) {
  display: grid;
  flex: 1 1 18rem;
  gap: var(--ext-space-1);
}
.ext-workshop__name {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-3);
}
.ext-workshop__name h3,
.ext-workshop__title {
  margin: 0;
  color: var(--ext-gold);
  font: normal 1.375rem var(--ext-font-display);
}
.ext-workshop__title {
  margin-top: var(--ext-space-2);
  font-size: 1.125rem;
}
.ext-workshop__verdict p,
.ext-workshop__ok {
  margin: 0;
}
.ext-workshop__verdict-actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ext-space-2);
}
.ext-workshop__cols {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr));
  gap: var(--ext-space-3);
}
/* As mesmas caixas de "Falta" e "Já tem" do Verificador. */
.ext-workshop__cols > section {
  padding: var(--ext-pad-box);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-workshop__cols h4 {
  margin: 0 0 var(--ext-space-3);
  color: var(--ext-ink);
  font: normal var(--ext-text-box) var(--ext-font-display);
}
.ext-workshop__cols h4[data-lack="true"] {
  color: var(--ext-verdict-skip);
}
.ext-workshop__now {
  color: var(--ext-gold);
  font-size: 0.8125rem;
}
.ext-workshop__picks {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 16rem), 1fr));
  gap: var(--ext-space-1) var(--ext-space-3);
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-workshop__picks li {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
}
.ext-workshop__picks li > span {
  display: grid;
  flex: 1;
  min-width: 0;
  line-height: 1.3;
}
.ext-workshop__picks img {
  width: 1.75rem;
  height: 1.75rem;
  object-fit: contain;
}
.ext-workshop__picks small {
  color: var(--ext-muted);
}
.ext-workshop__muted {
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-workshop__affixes {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-3);
  margin-bottom: var(--ext-space-3);
}
.ext-workshop__affix {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-2);
  font-family: var(--ext-font-display);
  color: var(--ext-muted);
}
.ext-workshop__pips {
  display: inline-flex;
  gap: 3px;
}
.ext-workshop__pips i {
  width: 0.6rem;
  height: 0.6rem;
  border: 1px solid var(--ext-bronze);
  border-radius: 50%;
}
.ext-workshop__pips i[data-used="true"] {
  background: var(--ext-gold);
  border-color: var(--ext-gold);
}
.ext-workshop__mods {
  display: grid;
  gap: var(--ext-space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-workshop__mods li {
  display: flex;
  align-items: baseline;
  gap: var(--ext-space-2);
  font-size: 1rem;
}
.ext-workshop__mods li[data-useful="true"] .ext-icon {
  color: var(--ext-verdict-run);
}
.ext-workshop__mods li .ext-workshop__bad {
  color: var(--ext-verdict-skip);
}
.ext-workshop__mods li[data-useful="false"] {
  color: var(--ext-muted);
}
.ext-workshop__mod-label {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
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
.ext-workshop__pool {
  margin-top: var(--ext-space-1);
  color: var(--ext-muted);
  font-size: 0.875rem;
}
.ext-workshop__pool p {
  margin: 0;
}
.ext-workshop__pool[data-empty="true"] p {
  color: var(--ext-verdict-caution);
}
.ext-workshop__ok {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-2);
  color: var(--ext-verdict-run);
}
.ext-workshop__steps {
  display: grid;
  gap: var(--ext-space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-workshop__steps > li {
  display: grid;
  grid-template-columns: 2.5rem 1fr auto;
  gap: var(--ext-space-3);
  padding: var(--ext-pad-box);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-workshop__steps > li[data-next="true"] {
  border-color: var(--ext-gold);
}
.ext-workshop__steps > li[data-later="true"] {
  opacity: var(--ext-dim);
}
.ext-workshop__steps > li[data-done="true"] {
  opacity: var(--ext-dim);
}
.ext-workshop__steps > li[data-done="true"] p {
  text-decoration: line-through;
}
.ext-workshop__step-body {
  display: grid;
  gap: var(--ext-space-1);
  min-width: 0;
}
.ext-workshop__step-body p {
  margin: 0;
}
.ext-workshop__list {
  display: grid;
  gap: 2px;
  margin: 0;
  padding-left: var(--ext-space-3);
  color: var(--ext-muted);
  font-size: 0.875rem;
  list-style: disc;
}
.ext-workshop__track {
  display: grid;
  gap: var(--ext-space-1);
  align-content: start;
}
.ext-workshop__cost {
  width: 6rem;
}
.ext-workshop__spent {
  display: flex;
  gap: var(--ext-space-2);
  margin: 0;
  color: var(--ext-gold);
  font-family: var(--ext-font-display);
}
</style>
