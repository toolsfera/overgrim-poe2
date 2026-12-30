<template>
  <div
    class="ext-theme ext-xp"
    :class="{ 'ext-xp-editing': xpEditing }"
    :data-tone="tone"
  >
    <!-- O tour põe um exemplo aqui. -->
    <slot>
      <AreaSights :editable="editable">
        <template v-if="editable" #actions>
          <AppButton
            variant="ghost"
            small
            icon-only
            icon="compress"
            :label="t('xp.thin')"
            @click="emit('thin')"
          />
        </template>
      </AreaSights>
    </slot>
    <img class="ext-xp__art" :src="widgetImage('experience-tracker')" alt="" />
    <div class="ext-xp__main">
      <div class="ext-xp__row">
        <span
          v-if="showExp && ready"
          class="ext-xp__value"
          :title="t('xp.value_hint')"
          >{{ expText }}</span
        >
        <span class="ext-xp__headline">{{ headline }}</span>
        <!-- O olho que esconde no jogo entra aqui (Widget.vue). -->
        <span class="ext-xp__eye" data-hud-corner />
      </div>
      <!-- Régua: um quadrado por nível de área. Verdes rendem bem; o alto é a área atual. -->
      <div
        v-if="ready"
        class="ext-xp__ruler"
        role="img"
        :aria-label="`${t('xp.area', [area])}. ${rangeText}`"
        :title="t('xp.gauge_hint')"
      >
        <span
          v-for="cell in cells"
          :key="cell.level"
          class="ext-xp__cell"
          :data-good="cell.good || undefined"
          :data-here="cell.here || undefined"
        />
      </div>
      <div class="ext-xp__row ext-xp__facts">
        <span class="ext-xp__level" :title="t('xp.level_hint')">
          {{ t("xp.level") }}
          <LevelStepper
            v-if="editable"
            :level="level"
            :known="known"
            @level="emit('level', $event)"
          />
          <GameLevel v-else :level="level" :known="known" />
        </span>
        <span v-if="ready" class="ext-xp__key ext-xp__key--here">{{
          t("xp.area", [area])
        }}</span>
        <span v-if="known" class="ext-xp__key ext-xp__key--good">{{
          rangeText
        }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import AppButton from "../components/ui/AppButton.vue";
import { computed } from "vue";
import { xpRuler } from "../../core/reference/xp-range";
import GameLevel from "./GameLevel.vue";
import LevelStepper from "./LevelStepper.vue";
import { widgetImage } from "../dock/widget-icons";
import AreaSights from "../area/AreaSights.vue";
import { useExtI18n } from "../i18n";
import { xpEditing } from "./xp-edit-store";
import type { Resting } from "../../core/reference/areas";
import { useXpView } from "./xp-view";

/** Quanto a área rende de XP, se vale ficar e quais áreas rendem melhor. */
const props = withDefaults(
  defineProps<{
    level: number;
    /** O nível veio do log ou do jogador; sem isso ele é só o padrão (1). */
    known: boolean;
    /** 0 enquanto o log não disse em que área o personagem está. */
    area: number;
    resting?: Resting;
    showExp: boolean;
    /** Overlay aberto: o nível pode ser corrigido com o mouse. */
    editable?: boolean;
  }>(),
  { editable: true, resting: undefined },
);
const emit = defineEmits<{
  (event: "level", value: number): void;
  (event: "thin"): void;
}>();
const { t } = useExtI18n();

const { ready, expText, rangeText, tone, headline } = useXpView(props);
const cells = computed(() => xpRuler(props.level, props.area));
</script>

<style scoped>
.ext-xp {
  --tone: var(--ext-muted);
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: center;
  gap: var(--ext-space-2) var(--ext-space-4);
  min-width: 22rem;
  padding: var(--ext-space-3) var(--ext-space-4);
  border: var(--ext-frame);
  border-radius: var(--ext-radius);
  background: var(--ext-panel-surface);
  box-shadow: var(--ext-shadow);
  white-space: nowrap;
}
.ext-xp[data-tone="good"] {
  --tone: var(--ext-verdict-run);
}
.ext-xp[data-tone="warn"] {
  --tone: var(--ext-verdict-caution);
}
.ext-xp[data-tone="bad"] {
  --tone: var(--ext-verdict-skip);
}
.ext-xp__art {
  width: 3rem;
  height: 3rem;
}
.ext-xp__main {
  display: flex;
  flex-direction: column;
  gap: var(--ext-space-2);
  min-width: 0;
}
.ext-xp__row {
  display: flex;
  align-items: baseline;
  gap: var(--ext-space-2);
}
.ext-xp__value {
  color: var(--tone);
  font-family: var(--ext-font-display);
  font-size: 1.625rem;
  line-height: 1;
}
.ext-xp__headline {
  color: var(--ext-ink);
  font-size: var(--ext-text-md);
}
.ext-xp__eye {
  /* Ícone e olho, do tamanho da pílula da bandeja dos escondidos. */
  width: 50px;
  height: 1.5rem;
  margin-block: calc(-1 * var(--ext-space-1));
  margin-inline-start: auto;
  align-self: center;
  anchor-name: --ext-hud-corner;
}
.ext-xp__ruler {
  display: flex;
  align-items: center;
  --pip-gap: 2px;
  gap: var(--pip-gap);
  height: 0.875rem;
}
.ext-xp__cell {
  flex: 1;
  height: 0.5rem;
  background: var(--ext-line);
}
.ext-xp__cell[data-good] {
  background: color-mix(in srgb, var(--ext-verdict-run) 70%, transparent);
}
.ext-xp__cell[data-here] {
  height: 100%;
  background: var(--tone);
  outline: 1px solid var(--ext-ink);
}
.ext-xp__facts {
  align-items: center;
  gap: var(--ext-space-4);
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-xp__level {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-2);
  min-height: var(--ext-control-sm);
}
.ext-xp__level strong {
  color: var(--ext-ink);
  font-weight: normal;
}
/* Legenda da régua: o quadrado repete a cor da área atual e das boas. */
.ext-xp__key {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-1);
}
.ext-xp__key::before {
  content: "";
  width: 0.5rem;
  height: 0.5rem;
  background: var(--tone);
}
.ext-xp__key--here::before {
  outline: 1px solid var(--ext-ink);
}
.ext-xp__key--good {
  margin-left: auto;
}
.ext-xp__key--good::before {
  background: color-mix(in srgb, var(--ext-verdict-run) 70%, transparent);
}
</style>
