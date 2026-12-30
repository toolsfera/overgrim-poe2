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

    <GemSheet
      v-if="current"
      :key="current.key"
      :card="current"
      :uncut="uncut"
      @impact="emit('impact')"
    />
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
import { AppSelectableRow, AppMasterDetail } from "../components";
import { useExtI18n } from "../i18n";
import GemSheet from "./GemSheet.vue";
import { openSkill } from "./open-skill";
import { useGemPlan, type GemCard } from "./use-gem-plan";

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
const cards = computed<GemCard[]>(() =>
  groups.value.flatMap((group): GemCard[] => group.cards),
);
const current = computed(
  () =>
    cards.value.find((card) => card.ref === openSkill.value) ?? cards.value[0],
);
const noteOf = (card: GemCard) =>
  card.missing
    ? t("build_checker.gems.cut.missing_tag")
    : card.steps.length
      ? t("build_checker.gems.pending_count", card.steps.length)
      : card.count;

/** Sem escolha feita, a aberta é a primeira: O que ajuda precisa abrir na mesma. */
watch(current, (card) => (openSkill.value ??= card?.ref), { immediate: true });

const layout = useTemplateRef("layout");

function pick(card: GemCard) {
  openSkill.value = card.ref;
  return layout.value?.reveal();
}
</script>

<style scoped>
.ext-gemv__guide,
.ext-gemv__group h3,
.ext-gemv__levels ul {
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
</style>
