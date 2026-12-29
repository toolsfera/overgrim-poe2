<template>
  <section class="ext-gemv">
    <p v-if="!guideGems" class="ext-gemv__muted">
      {{ t("build_checker.gems.no_guide") }}
    </p>

    <!-- O mesmo aviso valia para quase todas: aqui ele aparece uma vez só. -->
    <div v-if="lowGems.length" class="ext-gemv__levels">
      <ExtSlot size="3rem" :image="uncut.skill" icon="gem" />
      <p>
        <strong>{{
          t("build_checker.gems.levels_title", lowGems.length, {
            named: { level: lowExpected },
          })
        }}</strong>
      </p>
      <ul>
        <li v-for="gem in lowGems" :key="gem.name" :title="gem.name">
          <img v-if="gem.icon" :src="gem.icon" :alt="gem.name" />
          {{ gem.now }}
        </li>
      </ul>
    </div>

    <template v-if="todo.length">
      <header class="ext-gemv__order">
        <h3>{{ t("build_checker.gems.order") }}</h3>
        <ExtButton
          v-if="pinned"
          icon="pin"
          :aria-pressed="pinned.shown.value"
          :hint="t('build_checker.gems.pin_hint')"
          :label="
            t(
              pinned.shown.value
                ? 'build_checker.gems.unpin'
                : 'build_checker.gems.pin',
            )
          "
          @click="pinned.toggle"
        />
      </header>
      <ol class="ext-gemv__grid">
        <li
          v-for="(card, index) in todo"
          :key="card.key"
          class="ext-gemv__card"
          :data-urgency="card.urgency"
        >
          <header>
            <b>{{ index + 1 }}</b>
            <ExtSlot size="2.75rem" :image="card.icon" icon="gem" />
            <span class="ext-gemv__name">
              <component
                :is="openWidget ? 'button' : 'span'"
                :type="openWidget ? 'button' : undefined"
                :title="openHint(card.name)"
                @click="openGem(card.name)"
                >{{ card.name }}</component
              >
            </span>
            <template v-if="card.missing">
              <span class="ext-gemv__cut" :title="card.cut?.hint">
                <img :src="uncut.skill" alt="" />
                {{ card.cut?.level }}
              </span>
              <BuyButton :item="card.ref" kind="gem" />
            </template>
            <span v-else class="ext-gemv__muted">{{ card.count }}</span>
          </header>
          <p v-if="card.missing" class="ext-gemv__why">
            {{ t("build_checker.gems.get_skill") }} {{ card.becomes }}
          </p>

          <ul v-if="card.steps.length" class="ext-list ext-gemv__steps">
            <li
              v-for="step in card.steps"
              :key="`${step.take?.ref}>${step.put?.ref}`"
              :data-kind="step.kind"
              :data-waiting="
                (step.mark && isSwapPending(step.mark)) || undefined
              "
            >
              <span class="ext-gemv__do">{{ step.action }}</span>
              <div class="ext-gemv__change">
                <span v-if="step.take" class="ext-gemv__gem" data-out>
                  <img v-if="step.take.icon" :src="step.take.icon" alt="" />
                  <span>{{ step.take.name }}</span>
                </span>
                <ExtIcon v-if="step.take && step.put" name="arrow-right" />
                <button
                  v-if="step.put"
                  type="button"
                  class="ext-gemv__gem"
                  :title="openHint(step.put.name)"
                  @click="openGem(step.put.name)"
                >
                  <img v-if="step.put.icon" :src="step.put.icon" alt="" />
                  <span>{{ step.put.name }}</span>
                </button>
              </div>
              <div
                v-if="step.gain || step.put || step.mark"
                class="ext-gemv__meta"
              >
                <SwapGain v-if="step.gain" :gain="step.gain" />
                <span
                  v-if="step.put?.cut"
                  class="ext-gemv__cut"
                  :title="step.put.cut.hint"
                >
                  <img :src="uncut.support" alt="" />
                  {{ step.put.cut.level }}
                </span>
                <BuyButton v-if="step.put" :item="step.put.ref" kind="gem" />
                <SwapTick v-if="step.mark" :mark="step.mark" />
              </div>
              <p v-if="step.reason" class="ext-gemv__reason">
                {{ step.reason }}
              </p>
            </li>
          </ul>
          <p v-if="card.keep.length" class="ext-gemv__keep">
            <ExtIcon name="check" />
            {{ t("build_checker.gems.keep", [card.keep.join(", ")]) }}
          </p>
        </li>
      </ol>
    </template>

    <template v-for="group in rest" :key="group.id">
      <h3>
        {{
          t(
            group.id === "good" && !guideGems
              ? "build_checker.gems.yours"
              : `build_checker.gems.${group.id}`,
          )
        }}
      </h3>
      <ul class="ext-gemv__chips">
        <li v-for="card in group.cards" :key="card.key">
          <ExtSlot size="2.25rem" :image="card.icon" icon="gem" />
          <span>{{ card.name }}</span>
        </li>
      </ul>
    </template>
  </section>
</template>

<script lang="ts">
export default { name: "ExtGemView" };
</script>

<script setup lang="ts">
import { computed, watch } from "vue";
import type { Finding } from "../../core/build-checker/fundamentals";
import type { CharacterSnapshot } from "../../core/build-checker/types";
import type { PlannedGem } from "../../core/build-plan/types";
import type { Gem } from "../../core/reference/gems";
import { ExtButton, ExtIcon, ExtSlot } from "../components";
import { useOpenWidget } from "../composables/use-open-widget";
import { useExtI18n } from "../i18n";
import { gemsState } from "../reference/gems-store";
import BuyButton from "../trade/BuyButton.vue";
import SwapGain from "./SwapGain.vue";
import SwapTick from "./SwapTick.vue";
import { isSwapPending } from "./gem-swaps-store";
import { useGemPlan } from "./use-gem-plan";
import { usePinnedGems } from "./use-pinned-gems";

/** As habilidades contra o guia, como uma lista de trocas: tire esta, ponha aquela. */
const props = defineProps<{
  character: CharacterSnapshot;
  findings: Finding[];
  gems: Gem[];
  /** Gemas do guia na etapa do nível; sem guia, nada é comparado. */
  guideGems?: PlannedGem[];
}>();
const emit = defineEmits<{ (e: "pending" | "low", count: number): void }>();

const { t } = useExtI18n();
const openWidget = useOpenWidget();
const pinned = usePinnedGems();
const { uncut, lowGems, lowExpected, todo, rest } = useGemPlan(props);
const tips = computed(() =>
  [
    lowGems.value.length
      ? t("build_checker.gems.levels_how", [lowExpected.value])
      : "",
    rest.value.some((group) => group.id === "outside_title")
      ? t("build_checker.gems.outside_hint")
      : "",
  ].filter(Boolean),
);
defineExpose({ tips });
watch(
  () => todo.value.length,
  (count) => emit("pending", count),
  { immediate: true },
);

watch(
  () => lowGems.value.length,
  (count) => emit("low", count),
  { immediate: true },
);

const openHint = (gem: string) =>
  openWidget ? t("build_checker.hints.open_gem_hint", { gem }) : undefined;

/** Abre o guia de gemas já buscando esta gema. */
function openGem(name: string) {
  if (!openWidget) return;
  gemsState.kind = null;
  gemsState.attribute = null;
  gemsState.supportsFor = null;
  gemsState.query = name;
  openWidget("ext-gems");
}
</script>

<style scoped>
.ext-gemv {
  display: grid;
  gap: var(--ext-space-3);
}
.ext-gemv p,
.ext-gemv h3 {
  margin: 0;
}
.ext-gemv h3 {
  color: var(--ext-gold);
  font: normal var(--ext-text-box) var(--ext-font-display);
}
.ext-gemv small {
  display: block;
  color: var(--ext-muted);
  font-size: 0.8125rem;
  font-weight: normal;
}
.ext-gemv__order {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--ext-space-2);
}
.ext-gemv__muted {
  color: var(--ext-muted);
  font-size: 0.875rem;
}
.ext-gemv ul,
.ext-gemv ol {
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-gemv__levels {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-3);
  padding: var(--ext-pad-row);
  border: 1px solid
    color-mix(
      in srgb,
      color-mix(in srgb, var(--ext-verdict-caution) 38%, var(--ext-line)),
      transparent
    );
  border-radius: var(--ext-radius);
  background: color-mix(
    in srgb,
    var(--ext-verdict-caution) 6%,
    var(--ext-well)
  );
}
.ext-gemv__levels p {
  flex: 1 1 20rem;
}
.ext-gemv__levels ul,
.ext-gemv__chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ext-space-2) var(--ext-space-3);
}
.ext-gemv__levels li {
  display: flex;
  align-items: center;
  gap: var(--ext-space-1);
  color: var(--ext-verdict-caution);
}
.ext-gemv img {
  width: 2rem;
  height: 2rem;
  object-fit: contain;
}
.ext-gemv__grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-items: stretch;
  gap: var(--ext-space-3);
}
@container build-report (min-width: 78rem) {
  .ext-gemv__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
.ext-gemv__card {
  display: flex;
  flex-direction: column;
  gap: var(--ext-space-2);
  min-width: 0;
  padding: var(--ext-pad-box);
  border: var(--ext-report-hairline);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
  container: gem-card / inline-size;
}
.ext-gemv__card[data-urgency="urgent"] {
  border-color: color-mix(
    in srgb,
    color-mix(in srgb, var(--ext-verdict-caution) 40%, var(--ext-line)),
    transparent
  );
  background: color-mix(
    in srgb,
    var(--ext-verdict-caution) 7%,
    var(--ext-well)
  );
}
/* Marcada: a linha recua e só o "Desfazer" continua aceso. */
.ext-gemv__steps li[data-waiting] {
  opacity: 1;
}
.ext-gemv__steps
  li[data-waiting]
  :is(
    .ext-gemv__do,
    .ext-gemv__change,
    .ext-gemv__reason,
    .ext-gemv__meta > :not(.ext-swap)
  ) {
  opacity: var(--ext-dim);
}
.ext-gemv__card header {
  display: flex;
  align-items: center;
  gap: var(--ext-space-3);
  padding-bottom: var(--ext-space-2);
}
.ext-gemv__card header b {
  min-width: 1.25rem;
  color: var(--ext-gold);
  font: normal 1.375rem var(--ext-font-display);
  text-align: center;
}
.ext-gemv__name {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
  font-size: 1.0625rem;
  font-weight: 600;
}
.ext-gemv__why {
  color: var(--ext-verdict-skip);
}
.ext-gemv__steps li {
  display: grid;
  grid-template-columns: 4rem minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--ext-space-1) var(--ext-space-2);
  min-height: 3rem;
  padding: var(--ext-space-2);
  border-radius: var(--ext-radius);
}
.ext-gemv__do {
  color: var(--ext-muted);
  font-size: 0.875rem;
}
.ext-gemv__change,
.ext-gemv__meta {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
  min-width: 0;
}
.ext-gemv__change > i {
  flex: none;
  color: var(--ext-gold);
}
.ext-gemv__meta {
  justify-self: end;
}
@container gem-card (max-width: 33rem) {
  .ext-gemv__steps li {
    grid-template-columns: 3.5rem minmax(0, 1fr);
  }
  .ext-gemv__meta {
    grid-column: 2;
  }
}
@container gem-card (max-width: 21rem) {
  .ext-gemv__steps li {
    grid-template-columns: minmax(0, 1fr);
  }
  .ext-gemv__meta {
    grid-column: 1;
    justify-self: start;
  }
}
.ext-gemv__gem {
  display: flex;
  flex: 1 1 0;
  align-items: center;
  gap: var(--ext-space-2);
  min-width: 0;
  line-height: 1.3;
  text-align: start;
  overflow-wrap: anywhere;
}
.ext-gemv__gem img {
  flex: none;
}
.ext-gemv__gem[data-out] {
  color: var(--ext-muted);
}
.ext-gemv__gem[data-out] img {
  opacity: 0.55;
}
button.ext-gemv__gem:hover,
.ext-gemv__name button:hover {
  color: var(--ext-gold);
}
.ext-gemv__reason {
  grid-column: 1 / -1;
  min-width: 0;
  overflow-wrap: anywhere;
  color: var(--ext-muted);
  font-size: 0.8125rem;
  line-height: 1.3;
}
.ext-gemv__cut {
  display: flex;
  flex: none;
  align-items: center;
  gap: 2px;
  color: var(--ext-muted);
  font-size: 0.8125rem;
  white-space: nowrap;
  cursor: help;
}
.ext-gemv__cut img {
  width: 1.5rem;
  height: 1.5rem;
}
.ext-gemv__keep {
  margin-top: auto;
  padding-top: var(--ext-space-2);
  color: var(--ext-muted);
  font-size: 0.875rem;
}
.ext-gemv__keep i {
  color: var(--ext-verdict-run);
}
.ext-gemv__chips li {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
  padding: var(--ext-space-1) var(--ext-space-3) var(--ext-space-1)
    var(--ext-space-1);
  background: var(--ext-well);
  border-radius: var(--ext-radius);
}
</style>
