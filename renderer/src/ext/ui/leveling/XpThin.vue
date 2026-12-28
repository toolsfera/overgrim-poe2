<template>
  <div
    class="ext-theme ext-xp-thin"
    :class="{ 'ext-xp-editing': xpEditing }"
    :data-tone="tone"
  >
    <div class="ext-xp-thin__line">
      <template v-if="ready">
        <strong
          v-if="showExp"
          :title="`${headline}\n${explain}\n${rangeText}`"
          :data-tick="editable ? undefined : '[&quot;xp&quot;,0]'"
          >{{ t("xp.of_xp", [expText]) }}</strong
        >
        <span class="ext-xp-thin__area">{{ t("xp.area", [area]) }}</span>
        <!-- Só quando a área não rende bem: aí vale saber para onde ir. -->
        <span v-if="tone !== 'good'" class="ext-xp-thin__range">{{
          rangeText
        }}</span>
      </template>
      <span v-else class="ext-xp-thin__area">{{ headline }}</span>
      <span class="ext-xp-thin__level" :title="t('xp.level_hint')">
        {{ t("xp.level") }}
        <LevelStepper
          v-if="editable"
          :level="level"
          :known="known"
          @level="emit('level', $event)"
        />
        <GameLevel v-else :level="level" :known="known" />
      </span>
      <AreaSights :editable="!!editable" all-names />
      <ExtButton
        v-if="editable"
        variant="ghost"
        small
        icon-only
        icon="expand"
        class="ext-xp-thin__toggle"
        :label="t('xp.full')"
        @click="emit('full')"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import ExtButton from "../components/ExtButton.vue";
import AreaSights from "../area/AreaSights.vue";
import { useExtI18n } from "../i18n";
import GameLevel from "./GameLevel.vue";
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
const { ready, expText, explain, rangeText, tone, headline } = useXpView(props);
</script>

<style scoped>
.ext-xp-thin {
  --tone: var(--ext-muted);
  --ext-sight-icon: 1.25rem;
  /* O vão entre o relógio e o globo de mana, em 16:9. A largura fixa prende a linha à esquerda dele. */
  width: 38vw;
}
/* Do tamanho do que mostra: cresce para a direita. */
.ext-xp-thin__line {
  position: relative;
  isolation: isolate;
  display: flex;
  width: fit-content;
  max-width: 100%;
  height: 1.5rem;
  box-sizing: border-box;
  align-items: center;
  gap: var(--ext-space-3);
  padding: 0 2rem 0 var(--ext-space-3);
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
/* O fundo se dissolve no fim, com um filete em cima: sem caixa cortada sobre o jogo. */
.ext-xp-thin__line::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  border-top: 1px solid var(--ext-bronze);
  background: color-mix(in srgb, var(--ext-panel) 88%, transparent);
  mask-image: linear-gradient(to right, #000 calc(100% - 2.5rem), transparent);
  pointer-events: none;
}
.ext-xp-thin strong {
  color: var(--tone);
  font-weight: normal;
}
.ext-xp-thin__range {
  flex: none;
  color: var(--ext-muted);
}
/* Com chefe e baús na linha, o espaço é deles; as melhores áreas ficam na dica do ganho. */
.ext-xp-thin:has(.ext-sight) .ext-xp-thin__range {
  display: none;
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
  height: 1.25rem;
  min-height: 0;
  padding-block: 0;
}
.ext-xp-thin :deep(.ext-sights) {
  width: auto;
  min-width: 0;
  flex: 0 1 auto;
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
.ext-xp-thin__line:has(.ext-xp-thin__toggle) {
  padding-inline-end: var(--ext-space-3);
}
.ext-xp-thin__toggle {
  flex: none;
  margin-inline-start: auto;
}
</style>
