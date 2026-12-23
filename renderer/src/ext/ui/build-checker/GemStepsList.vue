<template>
  <p v-if="!todo.length" class="ext-gemw__done">
    <ExtIcon name="check" />
    {{ t("build_checker.gems.pinned_done") }}
  </p>
  <ol v-else class="ext-gemw__list">
    <li v-for="(card, index) in todo" :key="card.key">
      <header>
        <b>{{ index + 1 }}</b>
        <img :src="card.icon" alt="" />
        <span>
          {{ card.name }}
          <small>{{ card.english }}</small>
        </span>
        <span v-if="card.missing" class="ext-gemw__cut">
          <img :src="uncut.skill" alt="" />
          {{ card.cut?.level }}
        </span>
      </header>
      <p v-if="card.missing">
        {{ t("build_checker.gems.get_skill") }} {{ card.becomes }}
      </p>
      <ul v-if="card.steps.length">
        <li
          v-for="step in card.steps"
          :key="`${step.take?.ref}>${step.put?.ref}`"
          :data-idle="isIdle(step.gain) || undefined"
          :data-waiting="(step.mark && isSwapPending(step.mark)) || undefined"
        >
          <span class="ext-gemw__do">{{ step.action }}</span>
          <span v-if="step.take" class="ext-gemw__gem" data-out>
            <img :src="step.take.icon" alt="" />
            <span>
              {{ step.take.name }}
              <small>{{ step.take.english }}</small>
            </span>
          </span>
          <ExtIcon
            v-if="step.take && step.put"
            name="arrow-right"
            class="ext-gemw__arrow"
          />
          <span
            v-if="step.put"
            class="ext-gemw__gem"
            :data-in="step.take ? '' : undefined"
          >
            <img :src="step.put.icon" alt="" />
            <span>
              {{ step.put.name }}
              <small>{{ step.put.english }}</small>
            </span>
          </span>
          <SwapGain v-if="step.gain" :gain="step.gain" class="ext-gemw__gain" />
          <span v-if="step.put?.cut" class="ext-gemw__cut">
            <img :src="uncut.support" alt="" />
            {{ step.put.cut.level }}
          </span>
          <SwapTick v-if="step.mark" :mark="step.mark" class="ext-gemw__tick" />
        </li>
      </ul>
    </li>
  </ol>
</template>

<script setup lang="ts">
import type { Finding } from "../../core/build-checker/fundamentals";
import type { CharacterSnapshot } from "../../core/build-checker/types";
import type { PlannedGem } from "../../core/build-plan/types";
import type { Gem } from "../../core/reference/gems";
import { ExtIcon } from "../components";
import { useExtI18n } from "../i18n";
import SwapGain from "./SwapGain.vue";
import SwapTick from "./SwapTick.vue";
import { isSwapPending } from "./gem-swaps-store";
import { isIdle } from "./use-swap-gains";
import { useGemPlan } from "./use-gem-plan";

/** Os passos da aba Gemas, na mesma ordem e com os mesmos textos, para ler durante o jogo. */
const props = defineProps<{
  character: CharacterSnapshot;
  findings: Finding[];
  gems: Gem[];
  /** Gemas do guia na etapa do nível; sem guia, nada é comparado. */
  guideGems?: PlannedGem[];
}>();
const { t } = useExtI18n();
const { uncut, todo } = useGemPlan(props);
</script>

<style scoped>
.ext-gemw__list,
.ext-gemw__list ul {
  margin: 0;
  padding: 0;
  list-style: none;
}
/* Uma grade só: ação, sai, seta, entra, ganho, gema bruta e "já troquei" descem alinhados. */
.ext-gemw__list {
  display: grid;
  grid-template-columns: repeat(4, auto) minmax(auto, 1fr) auto auto;
  column-gap: var(--ext-space-3);
}
.ext-gemw__list > li,
.ext-gemw__list ul,
.ext-gemw__list ul li {
  display: grid;
  grid-template-columns: subgrid;
  grid-column: 1 / -1;
}
.ext-gemw__list > li {
  row-gap: var(--ext-space-2);
  padding-block: var(--ext-space-3);
}
.ext-gemw__list > li:last-child {
  padding-bottom: 0;
}
.ext-gemw__list > li + li {
  border-top: var(--ext-hairline);
}
.ext-gemw__list > li > header,
.ext-gemw__list > li > p {
  grid-column: 1 / -1;
}
.ext-gemw__list ul {
  row-gap: var(--ext-space-2);
}
.ext-gemw__list small {
  display: block;
  color: var(--ext-muted);
  font-size: var(--ext-text-xs);
  font-weight: normal;
}
.ext-gemw__list p,
.ext-gemw__done {
  margin: 0;
  color: var(--ext-muted);
}
.ext-gemw__list p {
  max-width: 26rem;
}
.ext-gemw__done .ext-icon {
  margin-right: var(--ext-space-1);
  color: var(--ext-verdict-run);
}
.ext-gemw__list ul li {
  align-items: center;
  line-height: 1.15;
}
.ext-gemw__list header,
.ext-gemw__gem,
.ext-gemw__cut {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
  line-height: 1.15;
}
.ext-gemw__list header {
  font-weight: 600;
}
/* O inglês ao lado do nome: a linha poupada vira respiro. */
.ext-gemw__list header small {
  display: inline;
  margin-left: var(--ext-space-1);
}
.ext-gemw__list header b {
  color: var(--ext-gold);
  min-width: 0.75rem;
  font: normal var(--ext-text-lg) var(--ext-font-display);
}
.ext-gemw__list img {
  flex: none;
  width: 1.5rem;
  height: 1.5rem;
  object-fit: contain;
}
.ext-gemw__do {
  grid-column: 1;
  color: var(--ext-muted);
}
.ext-gemw__list ul .ext-icon {
  color: var(--ext-gold);
}
.ext-gemw__gem {
  grid-column: 2 / span 3;
}
.ext-gemw__gem[data-out] {
  grid-column: 2;
  color: var(--ext-muted);
}
.ext-gemw__gem[data-out] img {
  opacity: 0.55;
}
.ext-gemw__arrow {
  grid-column: 3;
}
.ext-gemw__gem[data-in] {
  grid-column: 4;
}
.ext-gemw__cut {
  grid-column: 6;
  gap: var(--ext-space-1);
  margin-left: auto;
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
  font-weight: normal;
  white-space: nowrap;
}
.ext-gemw__gain {
  grid-column: 5;
}
.ext-gemw__tick {
  grid-column: 7;
}
/* O que o PoB mede em 0% recua: dá para ver de longe o que trocar. */
.ext-gemw__list ul li:is([data-idle], [data-waiting]) > :not(.ext-gemw__tick) {
  opacity: var(--ext-dim);
}
.ext-gemw__cut img {
  width: 1.25rem;
  height: 1.25rem;
}
</style>
