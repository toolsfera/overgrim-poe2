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
      <AreaSights :editable="!!editable" :room="room" />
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
      <!-- O olho que esconde no jogo entra aqui, no fim da linha (Widget.vue). -->
      <span class="ext-xp-thin__eye" data-hud-corner />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useWindowSize } from "@vueuse/core";
import { AppConfig } from "@/web/Config";
import ExtButton from "../components/ExtButton.vue";
import AreaSights from "../area/AreaSights.vue";
import { useExtI18n } from "../i18n";
import { rootFontPx } from "../layout/screen-scale";
import GameLevel from "./GameLevel.vue";
import LevelStepper from "./LevelStepper.vue";
import { xpEditing } from "./xp-edit-store";
import type { Resting } from "../../core/reference/areas";
import { useXpView } from "./xp-view";

/** O painel de experiência numa linha só, feito para caber em cima da barra de XP do jogo. */
const props = defineProps<{
  level: number;
  known: boolean;
  area: number;
  resting?: Resting;
  showExp: boolean;
  editable?: boolean;
}>();
const emit = defineEmits<{
  (e: "full"): void;
  (e: "level", value: number): void;
}>();
const { t } = useExtI18n();
const { ready, expText, explain, rangeText, tone, headline } = useXpView(props);

const { width } = useWindowSize();
/** A mesma largura do CSS (38vw), menos o que vem antes e depois dos ícones, em rem. */
const LINE = 0.38;
const TAKEN = { game: 19.5, editable: 26 };
const room = computed(
  () =>
    (width.value * LINE) / rootFontPx(AppConfig().fontSize) -
    TAKEN[props.editable ? "editable" : "game"],
);
</script>

<style scoped>
.ext-xp-thin {
  --tone: var(--ext-muted);
  --ext-sight-icon: 1.5rem;
  container-type: inline-size;
  /* O vão entre o relógio e o globo de mana, em 16:9. A largura fixa prende a linha à esquerda dele. */
  width: 38vw;
}
/* Do tamanho do que mostra: cresce para a direita. O mesmo filete fraco das dicas do jogo. */
.ext-xp-thin__line {
  display: flex;
  width: fit-content;
  max-width: 100%;
  height: 1.75rem;
  box-sizing: border-box;
  align-items: center;
  gap: var(--ext-space-4);
  padding: 0 var(--ext-space-1) 0 var(--ext-space-3);
  border: 1px solid color-mix(in srgb, var(--ext-gold) 28%, #000);
  background: rgb(4 4 3 / 88%);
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
  font: normal 1rem/1 var(--ext-font-display);
}
.ext-xp-thin__line > * {
  flex: none;
}
.ext-xp-thin :is(.ext-xp-thin__area, .ext-xp-thin__range) {
  color: var(--ext-muted);
}
/* Com chefe e baús na linha, o espaço é deles; as melhores áreas ficam na dica do ganho. */
.ext-xp-thin:has(.ext-sight) .ext-xp-thin__range {
  display: none;
}
.ext-xp-thin__level {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-1);
  color: var(--ext-muted);
}
/* Os botões cabem na altura da linha. */
.ext-xp-thin__level :deep(:is(.ext-button, .ext-input)) {
  height: 1.25rem;
  min-height: 0;
  padding-block: 0;
}
.ext-xp-thin :deep(.ext-sights) {
  flex-wrap: nowrap;
  width: auto;
  min-width: 0;
  gap: var(--ext-space-3);
  padding: 0;
  border: 0;
}
.ext-xp-thin :deep(:is(.ext-sight, .ext-sights__deaths)) {
  font-size: inherit;
}
.ext-xp-thin :deep(.ext-sight:not([data-state="open"]) img) {
  filter: grayscale(1) brightness(1.1);
  opacity: 0.6;
}
@container (max-width: 36rem) {
  .ext-xp-thin :deep(.ext-sights__guide) {
    display: none;
  }
  .ext-xp-thin__line {
    gap: var(--ext-space-3);
  }
  .ext-xp-thin :deep(.ext-sights) {
    --ext-sight-icon: 1.25rem;
    gap: var(--ext-space-1) var(--ext-space-2);
  }
}
.ext-xp-thin__eye {
  /* Ícone e olho, do tamanho da pílula da bandeja dos escondidos. */
  width: 50px;
  height: 1.5rem;
  margin-inline-start: calc(-1 * var(--ext-space-2));
  anchor-name: --ext-hud-corner;
}
</style>
