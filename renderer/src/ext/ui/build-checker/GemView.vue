<template>
  <AppMasterDetail ref="layout" class="ext-gemv">
    <template v-if="lowGems.length || !guideGems" #top>
      <p v-if="!guideGems" class="ext-gemv__guide">
        {{ t("build_checker.gems.no_guide") }}
      </p>
      <!-- O mesmo aviso valia para quase todas: aqui ele aparece uma vez só. -->
      <div v-if="lowGems.length" class="ext-gemv__levels">
        <strong>{{
          t("build_checker.gems.levels_title", lowGems.length, {
            named: { level: lowExpected },
          })
        }}</strong>
        <ul>
          <li v-for="gem in lowGems" :key="gem.name" :title="gem.name">
            <img v-if="gem.icon" :src="gem.icon" :alt="gem.name" />
            {{ gem.now }}
          </li>
        </ul>
      </div>
    </template>

    <template #list>
      <section v-for="group in groups" :key="group.id" class="ext-gemv__group">
        <h3>{{ group.title }}</h3>
        <div role="listbox" :aria-label="group.title">
          <AppSelectableRow
            v-for="(card, index) in group.cards"
            :key="card.key"
            :rank="group.id === 'todo' ? index + 1 : undefined"
            :image="card.icon"
            :name="card.name"
            :note="noteOf(card)"
            :selected="card === current"
            :quiet="group.id !== 'todo'"
            @click="pick(card)"
          />
        </div>
      </section>
    </template>

    <article v-if="current" :key="current.key" class="ext-gemv__sheet">
      <header>
        <img :src="current.icon" alt="" />
        <div>
          <h3>
            <component
              :is="openWidget ? 'button' : 'span'"
              :type="openWidget ? 'button' : undefined"
              :title="openHint(current.name)"
              @click="openGem(current.name)"
              >{{ current.name }}</component
            >
          </h3>
          <p v-if="current.missing">
            {{ t("build_checker.gems.get_skill") }} {{ current.becomes }}
          </p>
          <p v-else-if="current.count">{{ current.count }}</p>
          <p v-if="current.description" class="ext-gemv__does">
            {{ current.description }}
          </p>
        </div>
        <template v-if="current.missing">
          <span class="ext-gemv__cut" :title="current.cut?.hint">
            <img :src="uncut.skill" alt="" />
            {{ current.cut?.level }}
          </span>
          <BuyButton :item="current.ref" kind="gem" />
        </template>
        <AppButton
          v-if="pinned"
          :variant="pinned.shown.value ? 'default' : 'primary'"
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

      <section v-if="current.steps.length" class="ext-gemv__swaps">
        <div class="ext-gemv__sides" aria-hidden="true">
          <span>{{ t("build_checker.gems.leaves") }}</span>
          <span>{{ t("build_checker.gems.enters") }}</span>
        </div>
        <ul>
          <li
            v-for="step in current.steps"
            :key="`${step.take?.ref}>${step.put?.ref}`"
            :data-waiting="(step.mark && isSwapPending(step.mark)) || undefined"
          >
            <GemSwapLine
              v-bind="lineOf(step)"
              size="duel"
              :open-hint="step.put && openHint(step.put.name)"
              @open="step.put && openGem(step.put.name)"
            >
              <template v-if="step.put?.description" #about>
                {{ step.put.description }}
              </template>
            </GemSwapLine>
            <span class="ext-gemv__cut" :title="step.put?.cut?.hint">
              <template v-if="step.put?.cut">
                <img :src="uncut.support" alt="" />
                {{ step.put.cut.level }}
              </template>
            </span>
            <span class="ext-gemv__buy">
              <BuyButton v-if="step.put" :item="step.put.ref" kind="gem" />
            </span>
            <SwapTick v-if="step.mark" :mark="step.mark" />
          </li>
        </ul>
      </section>

      <!-- O que fica ocupa o resto da ficha: diz para que cada reforço está ali. -->
      <div class="ext-gemv__rest">
        <section v-if="current.keep.length">
          <h4 data-good>
            {{ t("build_checker.gems.kept", current.keep.length) }}
          </h4>
          <ul>
            <li v-for="gem in current.keep" :key="gem.ref">
              <img :src="gem.icon" alt="" />
              <span>
                <strong>{{ gem.name }}</strong>
                <small v-if="gem.description">{{ gem.description }}</small>
              </span>
            </li>
          </ul>
        </section>
        <section v-if="!current.missing">
          <h4>{{ t("build_checker.gems.beyond") }}</h4>
          <p>
            {{ t("build_checker.gems.beyond_text", { skill: current.name }) }}
          </p>
          <AppButton
            icon="trend-up"
            :label="t('build_checker.gems.beyond_open')"
            @click="emit('impact')"
          />
        </section>
      </div>
    </article>
  </AppMasterDetail>
</template>

<script lang="ts">
export default { name: "ExtGemView" };
</script>

<script setup lang="ts">
import { computed, useTemplateRef, watch } from "vue";
import type { Finding } from "../../core/build-checker/fundamentals";
import type { CharacterSnapshot } from "../../core/build-checker/types";
import type { PlannedGem } from "../../core/build-plan/types";
import type { Gem } from "../../core/reference/gems";
import { AppButton, AppSelectableRow, AppMasterDetail } from "../components";
import { useOpenWidget } from "../composables/use-open-widget";
import { useExtI18n } from "../i18n";
import { gemsState } from "../reference/gems-store";
import BuyButton from "../trade/BuyButton.vue";
import GemSwapLine from "./GemSwapLine.vue";
import SwapTick from "./SwapTick.vue";
import { isSwapPending } from "./gem-swaps-store";
import { openSkill } from "./open-skill";
import { useGemLine } from "./use-gem-line";
import { useGemPlan } from "./use-gem-plan";
import { usePinnedGems } from "./use-pinned-gems";

/** As habilidades contra o guia: escolhe-se uma, na ordem em que valem, e a ficha diz o que trocar. */
const props = defineProps<{
  character: CharacterSnapshot;
  findings: Finding[];
  gems: Gem[];
  /** Gemas do guia na etapa do nível; sem guia, nada é comparado. */
  guideGems?: PlannedGem[];
}>();
const emit = defineEmits<{
  (event: "pending" | "low", count: number): void;
  /** Ver a mesma habilidade em "O que ajuda". */
  (event: "impact"): void;
}>();

const { t } = useExtI18n();
const openWidget = useOpenWidget();
const pinned = usePinnedGems();
const { lineOf } = useGemLine();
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

/** Primeiro o que falta fazer, em ordem; depois, o que o guia não usa mais e o que já está bom. */
const groups = computed(() => [
  ...(todo.value.length
    ? [
        {
          id: "todo",
          title: t("build_checker.gems.order"),
          cards: todo.value,
        },
      ]
    : []),
  ...rest.value.map(({ id, cards }) => ({
    id,
    title: t(
      id === "good" && !props.guideGems
        ? "build_checker.gems.yours"
        : `build_checker.gems.${id}`,
    ),
    cards,
  })),
]);
type Card =
  (typeof todo.value)[number] | (typeof rest.value)[number]["cards"][number];
const cards = computed<Card[]>(() =>
  groups.value.flatMap((group): Card[] => group.cards),
);
const current = computed(
  () =>
    cards.value.find((card) => card.ref === openSkill.value) ?? cards.value[0],
);
const noteOf = (card: Card) =>
  card.missing
    ? t("build_checker.gems.cut.missing_tag")
    : card.steps.length
      ? t("build_checker.gems.pending_count", card.steps.length)
      : card.count;

/** Sem escolha feita, a aberta é a primeira: O que ajuda precisa abrir na mesma. */
watch(current, (card) => (openSkill.value ??= card?.ref), { immediate: true });

const layout = useTemplateRef("layout");

function pick(card: Card) {
  openSkill.value = card.ref;
  return layout.value?.reveal();
}

const openHint = (gem: string) =>
  openWidget ? t("build_checker.hints.open_gem_hint", { gem }) : undefined;

/** Abre o guia de gemas já buscando esta gema. */
function openGem(name: string) {
  if (!openWidget) {
    return;
  }

  gemsState.kind = null;
  gemsState.attribute = null;
  gemsState.supportsFor = null;
  gemsState.query = name;
  openWidget("ext-gems");
}
</script>

<style scoped>
.ext-gemv :is(p, h3, h4, ul) {
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-gemv img {
  flex: none;
  width: 2rem;
  height: 2rem;
  object-fit: contain;
}
.ext-gemv .ext-gemv__guide {
  padding: var(--ext-pad-box);
  color: var(--ext-muted);
}
.ext-gemv__levels {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--ext-space-1) var(--ext-space-4);
  padding: var(--ext-space-3) var(--ext-space-5);
  background: color-mix(
    in srgb,
    oklch(from var(--ext-verdict-caution) var(--ext-tint)) 7%,
    transparent
  );
  color: var(--ext-verdict-caution);
}
.ext-gemv__levels ul {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ext-space-1) var(--ext-space-3);
}
.ext-gemv__levels li {
  display: flex;
  align-items: center;
  gap: var(--ext-space-1);
}
.ext-gemv__levels img {
  width: 1.5rem;
  height: 1.5rem;
}
.ext-gemv__group {
  padding: var(--ext-space-4);
}
.ext-gemv__group + .ext-gemv__group {
  padding-top: 0;
}
.ext-gemv__group h3 {
  padding: 0 var(--ext-space-1) var(--ext-space-2);
  color: var(--ext-ink);
  font: normal var(--ext-text-lg) var(--ext-font-display);
}
.ext-gemv__group > div {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 12rem), 1fr));
  gap: var(--ext-space-2);
}
.ext-gemv__sheet {
  container-type: inline-size;
  display: grid;
  grid-template-rows: auto auto 1fr;
  min-width: 0;
}
.ext-gemv__sheet > header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-3) var(--ext-space-4);
  padding: var(--ext-pad-part);
}
.ext-gemv__sheet > header > img {
  width: 3.25rem;
  height: 3.25rem;
}
.ext-gemv__sheet > header > div {
  flex: 1 1 12rem;
  min-width: 0;
}
.ext-gemv__sheet h3 {
  color: var(--ext-gold);
  font: normal var(--ext-text-hero) / 1.2 var(--ext-font-display);
}
.ext-gemv__sheet h3 button:hover {
  color: var(--ext-ink);
}
.ext-gemv__sheet header p {
  color: var(--ext-muted);
}
.ext-gemv__swaps {
  padding-bottom: var(--ext-space-2);
  background: linear-gradient(
    180deg,
    color-mix(in srgb, var(--ext-bronze) 16%, transparent),
    transparent
  );
}
.ext-gemv__sides {
  display: none;
}
.ext-gemv__swaps li {
  display: flex;
  align-items: center;
  gap: var(--ext-space-4);
  min-height: 4rem;
  padding: var(--ext-space-3) var(--ext-space-5);
}
/* Marcada: a linha recua e só o "Desfazer" continua aceso. */
.ext-gemv__swaps li[data-waiting] > :not(.ext-swap) {
  opacity: var(--ext-dim);
}
.ext-gemv__cut {
  display: flex;
  flex: none;
  align-items: center;
  gap: var(--ext-space-2);
  min-width: 5.5rem;
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
  white-space: nowrap;
  cursor: help;
}
.ext-gemv__cut img {
  width: 1.5rem;
  height: 1.5rem;
}
/* Estreito, a troca fica com a linha inteira e os botões descem. */
@container (max-width: 34rem) {
  .ext-gemv__swaps li {
    flex-wrap: wrap;
    justify-content: flex-end;
    row-gap: 0;
    padding-block: var(--ext-space-2);
  }
  .ext-gemv__swaps li > :first-child {
    flex: 1 1 100%;
  }
}
.ext-gemv__buy {
  flex: none;
  min-width: var(--ext-control-sm);
}
.ext-gemv__does {
  max-width: 48rem;
  font-size: var(--ext-text-sm);
  text-wrap: pretty;
}
.ext-gemv__rest {
  display: grid;
  align-content: start;
  gap: var(--ext-space-5);
  padding: var(--ext-pad-part);
  background: color-mix(in srgb, var(--ext-ink) 4%, transparent);
}
.ext-gemv__rest h4 {
  padding-bottom: var(--ext-space-2);
  color: var(--ext-ink);
  font: normal var(--ext-text-lg) var(--ext-font-display);
}
.ext-gemv__rest h4[data-good] {
  color: var(--ext-verdict-run);
}
.ext-gemv__rest p {
  padding-bottom: var(--ext-space-2);
  color: var(--ext-muted);
}
.ext-gemv__rest ul {
  display: grid;
  gap: var(--ext-space-4);
}
.ext-gemv__rest li {
  display: flex;
  align-items: flex-start;
  gap: var(--ext-space-3);
}
.ext-gemv__rest strong {
  display: block;
  color: var(--ext-ink);
  font-weight: normal;
}
.ext-gemv__rest small {
  display: block;
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
  line-height: 1.4;
}
/* Frente a frente: o que sai de um lado, o que entra do outro, na mesma emenda em todas as linhas. */
@container (min-width: 46rem) {
  .ext-gemv__rest {
    grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr);
  }
  .ext-gemv__sides {
    display: grid;
    /* A mesma emenda das linhas: a largura delas sem o nível, o carrinho e o quadradinho. */
    grid-template-columns: calc((100% - 13.5rem) * 0.24) 6.75rem minmax(0, 1fr);
    gap: var(--ext-space-4);
    padding: var(--ext-space-4) var(--ext-space-5) 0;
    color: var(--ext-muted);
    font-family: var(--ext-font-display);
  }
  .ext-gemv__sides span:first-child {
    text-align: end;
  }
  .ext-gemv__sides span:last-child {
    grid-column: 3;
  }
}
</style>
