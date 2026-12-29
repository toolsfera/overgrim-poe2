<template>
  <div
    class="ext-tsample ext-tsample--gems"
    :data-moving="moving || undefined"
    aria-hidden="true"
  >
    <AppBadge tone="gold" :label="t('tour.sample.tag')" />
    <div class="ext-tsample__gems">
      <header>
        <h3>{{ t("build_checker.gems.pinned_name") }}</h3>
        <AppIcon name="eye" />
      </header>
      <p v-for="[take, put, gain] in SWAPS" :key="take">
        <img :src="gemIcon(take)" alt="" />
        <span class="ext-tsample__out">{{ localGemName(take) }}</span>
        <AppIcon name="arrow-right" />
        <img :src="gemIcon(put)" alt="" />
        <span>{{ localGemName(put) }}</span>
        <b>{{ gain }}</b>
      </p>
    </div>
  </div>
  <div
    class="ext-tsample ext-tsample--xp"
    :data-moving="moving || undefined"
    aria-hidden="true"
  >
    <AppBadge tone="gold" :label="t('tour.sample.tag')" />
    <XpStrip :level="44" known :area="45" show-exp :editable="false">
      <div class="ext-tsample__sights">
        <span v-for="[kind, name, done] in SIGHTS" :key="kind">
          <img :src="sightIcon(kind)" alt="" />
          {{ t(`tour.sample.${name}`) }}
          <AppIcon v-if="done" name="check" />
        </span>
      </div>
    </XpStrip>
  </div>
</template>

<script setup lang="ts">
import { gemIcon, localGemName } from "../../adapters/ee2-data/gem-text";
import { sightIcon } from "../area/sight-chips";
import { AppBadge, AppIcon } from "../components";
import { useExtI18n } from "../i18n";
import XpStrip from "../leveling/XpStrip.vue";

/**
 * O que fica sobre o jogo, com dados de mentira: no tour a faixa de verdade pode estar vazia ou
 * escondida pelo painel. No passo de mover, as duas ganham contorno e balançam.
 */
defineProps<{ moving?: boolean }>();
const { t } = useExtI18n();

const SWAPS = [
  ["Rapid Attacks I", "Feeding Frenzy II", "+51%"],
  ["Magnified Area I", "Rapid Attacks II", "+9%"],
] as const;
const SIGHTS = [
  ["boss", "area_boss", false],
  ["chest", "chest", true],
  ["gift", "bonus", false],
] as const;
</script>

<style scoped>
.ext-tsample {
  position: absolute;
  display: grid;
  gap: var(--ext-space-1);
  justify-items: start;
  pointer-events: none;
}
.ext-tsample--gems {
  top: 9%;
  left: 50%;
  margin-left: -14rem;
  width: 28rem;
}
/* Acima da paginação do tour, perto de onde ela fica no jogo. */
.ext-tsample--xp {
  right: 14%;
  bottom: 8.5rem;
}
.ext-tsample__gems {
  display: grid;
  gap: var(--ext-space-2);
  box-sizing: border-box;
  width: 100%;
  padding: var(--ext-space-2) var(--ext-space-4) var(--ext-space-3);
  border: var(--ext-frame);
  border-radius: var(--ext-radius);
  background: var(--ext-panel-surface);
}
.ext-tsample__gems header,
.ext-tsample__gems p,
.ext-tsample__sights,
.ext-tsample__sights span {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
  margin: 0;
}
.ext-tsample__gems h3 {
  flex: 1;
  margin: 0;
  color: var(--ext-gold);
  font: normal var(--ext-text-md) var(--ext-font-display);
}
.ext-tsample__gems .ext-icon {
  color: var(--ext-gold);
}
.ext-tsample__gems img {
  width: 1.5rem;
  height: 1.5rem;
}
.ext-tsample__out {
  color: var(--ext-muted);
}
.ext-tsample__gems b {
  margin-left: auto;
  color: var(--ext-verdict-run);
}
.ext-tsample__sights {
  grid-column: 1 / -1;
  gap: var(--ext-space-3);
  padding-bottom: var(--ext-space-2);
  border-bottom: 1px solid var(--ext-line);
  font-size: var(--ext-text-sm);
}
.ext-tsample__sights img {
  width: 1.75rem;
  height: 1.75rem;
}
.ext-tsample__sights .ext-icon {
  color: var(--ext-verdict-run);
}
/* O mesmo contorno do modo de mover. */
.ext-tsample[data-moving] {
  outline: 1px dashed var(--ext-gold);
  outline-offset: 6px;
  animation: ext-tsample-move 3.2s ease-in-out infinite;
}
.ext-tsample--xp[data-moving] {
  animation-delay: -1.6s;
}
@keyframes ext-tsample-move {
  0%,
  15%,
  100% {
    transform: none;
  }
  50%,
  65% {
    transform: translate(3rem, -1.25rem);
  }
}
@media (prefers-reduced-motion: reduce) {
  .ext-tsample[data-moving] {
    animation: none;
  }
}
</style>
