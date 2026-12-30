<template>
  <div class="ext-ai-cards">
    <p v-if="answer.summary" class="ext-ai-cards__summary">
      {{ answer.summary }}
    </p>
    <ol v-if="steps.length" class="ext-ai-cards__steps">
      <li
        v-for="(card, index) in steps"
        :key="index"
        class="ext-ai-cards__card"
      >
        <span class="ext-ai-cards__number" aria-hidden="true">{{
          index + 1
        }}</span>
        <AiCardBody :card="card" />
      </li>
    </ol>
    <ul v-if="others.length" class="ext-ai-cards__list">
      <li
        v-for="(card, index) in others"
        :key="index"
        class="ext-ai-cards__card"
        :data-kind="card.kind"
      >
        <AppIcon
          :name="card.kind === 'risk' ? 'warning' : 'tip'"
          class="ext-ai-cards__icon"
          :title="t(`context_ai.kinds.${card.kind}`)"
          :aria-label="t(`context_ai.kinds.${card.kind}`)"
        />
        <AiCardBody :card="card" />
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import AppIcon from "../components/ui/AppIcon.vue";
import { computed, defineComponent, h, type PropType } from "vue";
import type { AiCard, StructuredAnswer } from "../../core/ai/structured-answer";
import { useExtI18n } from "../i18n";

const props = defineProps<{ answer: StructuredAnswer }>();
const { t } = useExtI18n();
const steps = computed(() =>
  props.answer.cards.filter((card) => card.kind === "step"),
);
const others = computed(() =>
  props.answer.cards.filter((card) => card.kind !== "step"),
);

const AiCardBody = defineComponent({
  props: { card: { type: Object as PropType<AiCard>, required: true } },
  setup(required) {
    return () =>
      h("div", { class: "ext-ai-cards__body" }, [
        required.card.title ? h("strong", required.card.title) : null,
        required.card.item
          ? h("span", { class: "ext-ai-cards__item" }, required.card.item)
          : null,
        required.card.detail ? h("p", required.card.detail) : null,
      ]);
  },
});
</script>

<style scoped>
.ext-ai-cards {
  display: grid;
  gap: var(--ext-space-2);
  max-height: min(22rem, 45vh);
  overflow-y: auto;
}
.ext-ai-cards__summary {
  margin: 0;
  color: var(--ext-ink);
}
.ext-ai-cards__steps,
.ext-ai-cards__list {
  display: grid;
  gap: var(--ext-space-1);
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-ai-cards__card {
  display: grid;
  grid-template-columns: 1.5rem 1fr;
  gap: var(--ext-space-2);
  padding: var(--ext-pad-row);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-ai-cards__card[data-kind="risk"] {
  background: color-mix(
    in srgb,
    oklch(from var(--ext-verdict-skip) var(--ext-tint)) 12%,
    var(--ext-well)
  );
}
.ext-ai-cards__number {
  display: grid;
  place-items: center;
  width: 1.5rem;
  height: 1.5rem;
  border: 1px solid var(--ext-edge);
  border-radius: 50%;
  color: var(--ext-gold);
  font-family: var(--ext-font-display);
  font-size: 0.8125rem;
}
.ext-ai-cards__icon {
  padding-top: var(--ext-space-1);
  color: var(--ext-muted);
  text-align: center;
}
.ext-ai-cards__card[data-kind="risk"] .ext-ai-cards__icon {
  color: var(--ext-verdict-skip);
}
.ext-ai-cards__body {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0 var(--ext-space-2);
  min-width: 0;
}
.ext-ai-cards__body :deep(strong) {
  color: var(--ext-gold);
}
.ext-ai-cards__body :deep(p) {
  flex-basis: 100%;
  margin: 0;
  overflow-wrap: anywhere;
}
.ext-ai-cards__item {
  padding: 0 var(--ext-space-1);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  color: var(--ext-muted);
  font-size: 0.75rem;
}
</style>
