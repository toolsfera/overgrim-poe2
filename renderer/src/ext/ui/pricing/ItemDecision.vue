<template>
  <header
    class="ext-theme ext-decision"
    :data-tone="decision?.tone"
    :data-compact="compact"
  >
    <ItemTitle v-if="item.rarity" :item="item" class="ext-decision__item" />
    <h3 v-else class="ext-decision__name">{{ item.info.name }}</h3>
    <p v-if="decision" class="ext-decision__text" role="status" :title="full">
      <strong>{{ action }}</strong>
      <span v-if="why">{{ why }}</span>
    </p>
    <ExtBadge
      v-if="staleGameData"
      tone="warn"
      icon="warning"
      :label="t('game_data.stale_short', [staleGameData.data])"
      :hint="t('game_data.stale', [staleGameData.game, staleGameData.data])"
    />
    <ItemImpact :item="item" class="ext-decision__gain" />
    <CompactToggle class="ext-decision__toggle" />
    <button
      type="button"
      class="ext-decision__close"
      :title="t('toast.close')"
      :aria-label="t('toast.close')"
      @click="emit('close')"
    >
      <ExtIcon name="close" />
    </button>
  </header>
</template>

<script setup lang="ts">
import ExtBadge from "../components/ExtBadge.vue";
import ExtIcon from "../components/ExtIcon.vue";
import { computed } from "vue";
import type { ParsedItem } from "@/parser";
import { itemDecision } from "../../core/pricing/item-decision";
import { selectedBuild } from "../build-checker/selected-build";
import { staleGameData } from "../game-data/game-data-store";
import { useExtI18n } from "../i18n";
import { yieldsText } from "./destination-text";
import CompactToggle from "./CompactToggle.vue";
import ItemImpact from "./ItemImpact.vue";
import ItemTitle from "./ItemTitle.vue";
import { useJointView } from "./joint-view";

/** O item e o que fazer com ele, por cima das telas abertas juntas. */
defineProps<{
  item: ParsedItem;
  /** Janela estreita: o nome em cima, a resposta embaixo. */
  compact?: boolean;
}>();
const emit = defineEmits<{ (e: "close"): void }>();
const { t } = useExtI18n();
const joint = useJointView();

const decision = computed(() =>
  itemDecision({
    answer: joint?.answer.value?.key,
    swap: joint?.answer.value?.swap,
    hasBuild: !!selectedBuild.value,
    worn: joint?.answer.value?.worn,
    orb: joint?.orb.value,
    destination: joint?.destination.value?.kind,
  }),
);
const action = computed(() =>
  decision.value ? t(`item_decision.action.${decision.value.action}`) : "",
);
const why = computed(() => {
  if (!decision.value) return "";
  const { reason, cheap } = decision.value;
  const parts = [
    reason !== "none" && t(`item_decision.reason.${reason}`),
    cheap && t("item_decision.cheap"),
  ].filter(Boolean);
  const text = [
    parts.join(t("destination.and")),
    // Com dois lugares possíveis, "supera a sua peça" não diz qual delas.
    ["better", "even", "worse", "empty"].includes(reason) &&
      joint?.answer.value?.replaces,
  ]
    .filter(Boolean)
    .join(". ");
  const yields = cheap && joint?.destination.value?.yields;
  return yields && yields.length
    ? [text, t("item_decision.yields", { items: yieldsText(yields, t) })]
        .filter(Boolean)
        .join(". ")
    : text;
});
const full = computed(() => [action.value, why.value].join(": "));
</script>

<style scoped>
.ext-decision {
  --tone: var(--ext-verdict-caution);
  display: flex;
  align-items: center;
  gap: var(--ext-space-4);
  height: 100%;
  padding: 0 var(--ext-space-3);
  border-bottom: 1px solid var(--ext-bronze);
  background: var(--ext-bg);
  color: var(--ext-ink);
  font-family: var(--ext-font-body);
}
.ext-decision[data-tone="go"] {
  --tone: var(--ext-verdict-run);
}
.ext-decision[data-tone="no"] {
  --tone: var(--ext-verdict-skip);
}
.ext-decision__item.ext-item-title {
  flex: 0 1 auto;
  min-width: 0;
  max-width: 45%;
  margin: 0;
  text-align: start;
}
.ext-decision__item :deep(> *),
.ext-decision__text > * {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ext-decision__text {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  padding-inline-start: var(--ext-space-3);
  border-inline-start: 3px solid var(--tone);
  line-height: 1.3;
}
.ext-decision__text strong {
  color: var(--tone);
  font: 1.125rem/1.3 var(--ext-font-display);
}
.ext-decision__text span {
  display: -webkit-box;
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
  line-height: 1.2;
  white-space: normal;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}
/* A resposta ocupa o meio; os números e o fechar ficam sempre na ponta. */
.ext-decision__gain,
.ext-decision__toggle {
  margin-inline-start: auto;
}
.ext-decision__gain + .ext-decision__toggle {
  margin-inline-start: 0;
}
.ext-decision[data-compact="true"] {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto;
  gap: var(--ext-space-2) 0;
  height: auto;
  padding: var(--ext-space-2) var(--ext-space-2) var(--ext-space-3)
    var(--ext-space-4);
}
[data-compact="true"] > .ext-decision__item.ext-item-title,
[data-compact="true"] > .ext-decision__name {
  grid-area: 1 / 1;
  max-width: none;
}
.ext-decision__name {
  align-self: center;
  font: 1rem var(--ext-font-display);
}
[data-compact="true"] > .ext-decision__toggle {
  grid-area: 1 / 2;
}
[data-compact="true"] > .ext-decision__close {
  grid-area: 1 / 3;
}
[data-compact="true"] > :is(.ext-decision__text, .ext-decision__gain) {
  grid-column: 1 / -1;
  margin-inline-start: 0;
}
[data-compact="true"] > .ext-decision__gain {
  --gain-align: start;
}
.ext-decision__close {
  display: grid;
  flex: none;
  place-items: center;
  width: 2rem;
  height: 2rem;
  border-radius: var(--ext-radius);
  color: var(--ext-muted);
}
.ext-decision__close:hover {
  background: var(--ext-panel-raised);
  color: var(--ext-ink);
}
</style>
