<template>
  <div
    class="ext-theme ext-xp-thin"
    :class="{ 'ext-xp-editing': xpEditing }"
    :data-tone="tone"
  >
    <template v-if="ready">
      <strong v-if="showExp" :title="`${headline}\n${t('xp.value_hint')}`">{{
        expText
      }}</strong>
      <span class="ext-xp-thin__area" :title="rangeText">{{
        t("xp.area", [area])
      }}</span>
    </template>
    <span v-else class="ext-xp-thin__area">{{ headline }}</span>
    <span
      v-if="editable"
      class="ext-xp-thin__level"
      :title="t('xp.level_hint')"
    >
      {{ t("xp.level") }}
      <LevelStepper
        :level="level"
        :known="known"
        @level="emit('level', $event)"
      />
    </span>
    <AreaSights :editable="!!editable" all-names />
    <button
      v-if="editable"
      type="button"
      class="ext-xp-thin__toggle"
      :title="t('xp.full')"
      :aria-label="t('xp.full')"
      @click="emit('full')"
    >
      <ExtIcon name="expand" />
    </button>
  </div>
</template>

<script setup lang="ts">
import ExtIcon from "../components/ExtIcon.vue";
import AreaSights from "../area/AreaSights.vue";
import { useExtI18n } from "../i18n";
import LevelStepper from "./LevelStepper.vue";
import { xpEditing } from "./xp-edit-store";
import { useXpView } from "./xp-view";

/** O painel de experiência numa linha só, feito para caber em cima da barra de XP do jogo. */
const props = defineProps<{
  level: number;
  known: boolean;
  area: number;
  showExp: boolean;
  editable?: boolean;
}>();
const emit = defineEmits<{
  (e: "full"): void;
  (e: "level", value: number): void;
}>();
const { t } = useExtI18n();
const { ready, expText, rangeText, tone, headline } = useXpView(props);
</script>

<style scoped>
.ext-xp-thin {
  --tone: var(--ext-muted);
  --ext-sight-icon: 1.375rem;
  display: flex;
  /* A largura do vão entre o relógio e o globo de mana, em 16:9. */
  width: 38vw;
  height: 1.625rem;
  box-sizing: border-box;
  align-items: center;
  gap: var(--ext-space-3);
  padding: 0 var(--ext-space-2);
  background: color-mix(in srgb, var(--ext-panel) 82%, transparent);
  color: var(--ext-ink);
  font-size: 0.875rem;
  line-height: 1.2;
  white-space: nowrap;
}
.ext-xp-thin[data-tone="good"] {
  --tone: var(--ext-verdict-run);
}
.ext-xp-thin[data-tone="warn"] {
  --tone: var(--ext-verdict-caution);
}
.ext-xp-thin[data-tone="bad"] {
  --tone: var(--ext-verdict-skip);
}
.ext-xp-thin strong {
  color: var(--tone);
  font-weight: normal;
}
.ext-xp-thin strong,
.ext-xp-thin__area {
  flex: none;
}
.ext-xp-thin__area {
  color: var(--ext-muted);
}
.ext-xp-thin__level {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: var(--ext-space-2);
}
/* Os botões cabem na altura da linha. */
.ext-xp-thin__level :deep(:is(.ext-button, .ext-input)) {
  height: 1.375rem;
  min-height: 0;
  padding-block: 0;
}
.ext-xp-thin :deep(.ext-sights) {
  width: auto;
  min-width: 0;
  flex: 1;
  gap: var(--ext-space-3);
  padding: 0;
  border: 0;
}
.ext-xp-thin :deep(.ext-sight),
.ext-xp-thin :deep(.ext-sights__deaths) {
  font-size: inherit;
}
.ext-xp-thin :deep(.ext-sight) {
  gap: var(--ext-space-2);
}
/* Sem espaço, encurta primeiro o nome do que já foi feito. */
.ext-xp-thin :deep(.ext-sight:not([data-state="open"])) {
  flex-shrink: 20;
}
/* Sobre o jogo, o ícone apagado do painel some: aqui o feito fica cinza claro. */
.ext-xp-thin :deep(.ext-sight:not([data-state="open"]) img) {
  filter: grayscale(1) brightness(1.1);
}
.ext-xp-thin :deep(.ext-sight:not([data-state="open"]) .ext-sight__name) {
  color: var(--ext-muted);
}
.ext-xp-thin__toggle {
  margin-left: auto;
  color: var(--ext-muted);
}
.ext-xp-thin__toggle:hover {
  color: var(--ext-gold);
}
</style>
