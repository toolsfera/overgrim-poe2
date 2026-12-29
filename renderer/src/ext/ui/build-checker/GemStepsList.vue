<template>
  <div class="ext-geml">
    <GemStatusBar
      :capacity="capacity"
      :low="lowGems.length"
      :level="lowExpected"
    />

    <p v-if="!todo.length && !outsideCards.length" class="ext-geml__done">
      <ExtIcon name="check" />
      {{ t("build_checker.gems.pinned_done") }}
    </p>

    <ol v-if="todo.length" class="ext-geml__list">
      <li v-for="(card, index) in todo" :key="card.key" class="ext-geml__card">
        <header :title="card.english">
          <b>{{ index + 1 }}</b>
          <img :src="card.icon" alt="" draggable="false" />
          <span>{{ card.name }}</span>
          <template v-if="card.missing">
            <small :title="card.cut?.hint">{{ shortLevel(card.tier) }}</small>
            <GemCopyButton
              :name="card.cutName"
              :hint="card.cut?.hint || card.english"
            />
          </template>
        </header>
        <p v-if="card.missing" class="ext-geml__miss">
          {{ t("build_checker.gems.get_skill") }} {{ card.becomes }}
        </p>

        <ul v-if="card.steps.length">
          <li
            v-for="step in card.steps"
            :key="`${step.take?.ref}>${step.put?.ref}`"
            class="ext-geml__step"
            :data-waiting="(step.mark && isSwapPending(step.mark)) || undefined"
          >
            <GemSwapLine v-bind="lineOf(step)" />
            <span class="ext-geml__lvl" :title="step.put?.cut?.hint">{{
              shortLevel(step.put?.tier)
            }}</span>
            <GemCopyButton
              v-if="step.put"
              :name="step.put.cutName"
              :hint="step.put.cut?.hint || step.put.english"
            />
            <SwapTick v-if="step.mark" :mark="step.mark" />
          </li>
        </ul>
      </li>
    </ol>

    <section v-if="outsideCards.length" class="ext-geml__outside">
      <h4 class="ext-caption">
        {{ t("build_checker.gems.outside.heading") }}
      </h4>
      <div v-for="card in outsideCards" :key="card.key" class="ext-geml__step">
        <GemSwapLine
          :name="card.name"
          :english="card.english"
          :icon="card.icon"
          :why="
            t(
              card.fromItem
                ? 'build_checker.gems.outside.from_item'
                : 'build_checker.gems.outside.slot_alert',
            )
          "
          :flags="[]"
        />
        <ExtButton
          small
          :label="t('build_checker.gems.outside.accept')"
          :data-hud-act="`accept:${card.skillId}`"
          @click="acceptOutsideSkill(card.skillId)"
        />
      </div>
    </section>

    <ExtButton
      v-if="acceptedOutsideCount > 0"
      small
      variant="ghost"
      class="ext-geml__restore"
      :label="t('build_checker.gems.outside.restore', acceptedOutsideCount)"
      data-hud-act="restore-outside"
      @click="restoreAllOutside()"
    />
  </div>
</template>

<script setup lang="ts">
import type { Finding } from "../../core/build-checker/fundamentals";
import type { CharacterSnapshot } from "../../core/build-checker/types";
import type { PlannedGem } from "../../core/build-plan/types";
import type { Gem } from "../../core/reference/gems";
import { ExtButton, ExtIcon } from "../components";
import { useExtI18n } from "../i18n";
import GemCopyButton from "./GemCopyButton.vue";
import GemStatusBar from "./GemStatusBar.vue";
import GemSwapLine from "./GemSwapLine.vue";
import SwapTick from "./SwapTick.vue";
import {
  acceptedOutsideCount,
  acceptOutsideSkill,
  restoreAllOutside,
} from "./accepted-outside-store";
import { isSwapPending } from "./gem-swaps-store";
import { useGemLine } from "./use-gem-line";
import { useGemPlan } from "./use-gem-plan";

/** Lista compacta de trocas de gemas para usar junto com a tela de Habilidades do jogo. */
const props = defineProps<{
  character: CharacterSnapshot;
  findings: Finding[];
  gems: Gem[];
  /** Gemas do guia na etapa do nível; sem guia, nada é comparado. */
  guideGems?: PlannedGem[];
}>();
const { t } = useExtI18n();
const { lineOf, shortLevel } = useGemLine();
const { todo, outsideCards, capacity, lowGems, lowExpected } =
  useGemPlan(props);
</script>

<style scoped>
.ext-geml,
.ext-geml__list {
  display: grid;
  gap: var(--ext-space-2);
}
.ext-geml :is(ol, ul) {
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-geml__card {
  padding: var(--ext-space-2);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
/* A habilidade nomeia o grupo; o destaque da linha é a gema que entra. */
.ext-geml__card header {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
  color: var(--ext-muted);
  font: normal var(--ext-text-md) var(--ext-font-display);
}
.ext-geml__card header b {
  min-width: 1rem;
  color: var(--ext-gold);
  font-weight: normal;
  text-align: center;
}
.ext-geml__card header img {
  width: 1.25rem;
  height: 1.25rem;
  object-fit: contain;
}
.ext-geml__card header span {
  flex: 1;
  min-width: 0;
}
.ext-geml__miss {
  margin: 0;
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-geml__step {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
  min-height: 2rem;
  padding: 2px 0;
}
.ext-geml__step[data-waiting] > :not(.ext-swap) {
  opacity: var(--ext-dim);
}
.ext-geml__lvl {
  flex: none;
  min-width: 2rem;
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
  text-align: end;
  white-space: nowrap;
}
.ext-geml__done {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
  margin: 0;
  color: var(--ext-muted);
}
.ext-geml__done .ext-icon {
  color: var(--ext-verdict-run);
}
.ext-geml__outside {
  padding: var(--ext-space-2);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-geml__restore {
  justify-self: start;
}
</style>
