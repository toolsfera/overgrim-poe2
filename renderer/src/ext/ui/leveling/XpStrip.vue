<template>
  <div
    class="ext-theme ext-xp"
    :class="{ 'ext-xp-editing': xpEditing }"
    :data-tone="tone"
  >
    <!-- O tour põe um exemplo aqui. -->
    <slot><AreaSights :editable="editable" /></slot>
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
        <button
          v-if="editable"
          type="button"
          class="ext-xp__thin"
          :title="t('xp.thin')"
          :aria-label="t('xp.thin')"
          @click="emit('thin')"
        >
          <ExtIcon name="compress" />
        </button>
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
          <!-- Com o overlay fechado não há mouse: mostra só o número. -->
          <LevelStepper
            v-if="editable"
            :level="level"
            :known="known"
            @level="emit('level', $event)"
          />
          <strong v-else>{{ known ? level : "?" }}</strong>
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
import ExtIcon from "../components/ExtIcon.vue";
import { computed } from "vue";
import { xpRuler } from "../../core/reference/xp-range";
import LevelStepper from "./LevelStepper.vue";
import { widgetImage } from "../dock/widget-icons";
import AreaSights from "../area/AreaSights.vue";
import { useExtI18n } from "../i18n";
import { xpEditing } from "./xp-edit-store";
import { useXpView } from "./xp-view";

/** Quanto a área rende de XP, se vale ficar e quais áreas rendem melhor. */
const props = withDefaults(
  defineProps<{
    level: number;
    /** O nível veio do log ou do jogador; sem isso ele é só o padrão (1). */
    known: boolean;
    /** 0 enquanto o log não disse em que área o personagem está. */
    area: number;
    showExp: boolean;
    /** Overlay aberto: o nível pode ser corrigido com o mouse. */
    editable?: boolean;
  }>(),
  { editable: true },
);
const emit = defineEmits<{
  (e: "level", value: number): void;
  (e: "thin"): void;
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
  gap: var(--ext-space-2) var(--ext-space-3);
  min-width: 21rem;
  padding: var(--ext-space-2) var(--ext-space-3);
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
  width: 2.5rem;
  height: 2.5rem;
}
.ext-xp__main {
  display: flex;
  flex-direction: column;
  gap: var(--ext-space-1);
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
  font-size: 1.375rem;
  line-height: 1;
}
.ext-xp__headline {
  color: var(--ext-ink);
  font-size: var(--ext-text-sm);
}
.ext-xp__thin {
  margin-left: auto;
  color: var(--ext-muted);
}
.ext-xp__thin:hover {
  color: var(--ext-gold);
}
.ext-xp__ruler {
  display: flex;
  align-items: center;
  gap: 2px;
  height: 0.875rem;
}
.ext-xp__cell {
  flex: 1;
  height: 0.375rem;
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
  gap: var(--ext-space-3);
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-xp__level {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-1);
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
  gap: 0.375rem;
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
