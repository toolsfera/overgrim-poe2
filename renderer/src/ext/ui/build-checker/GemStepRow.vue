<template>
  <li
    class="ext-gemrow"
    :data-size="size"
    :data-selected="selected || undefined"
    :data-waiting="(mark && isSwapPending(mark)) || undefined"
  >
    <GemSwapLine
      v-bind="line"
      :size="size"
      :hit="Boolean(act)"
      :data-hud-act="act"
      @click="act && emit('pick')"
    >
      <template v-if="skill" #before>
        <span class="ext-gemrow__skill">{{ skill }}</span>
      </template>
    </GemSwapLine>
    <span v-if="level !== undefined" class="ext-gemrow__level">{{
      level
    }}</span>
    <span class="ext-gemrow__copy">
      <GemCopyButton
        v-if="!line.leaving"
        :name="gem.cutName"
        :hint="gem.english"
      />
    </span>
    <SwapTick v-if="mark" :mark="mark" />
  </li>
</template>

<script lang="ts">
export default { name: "ExtGemStepRow" };
</script>

<script setup lang="ts">
import GemCopyButton from "./GemCopyButton.vue";
import GemSwapLine from "./GemSwapLine.vue";
import SwapTick from "./SwapTick.vue";
import { isSwapPending, type SwapMark } from "./gem-swaps-store";
import type { GemLine } from "./use-gem-line";
import type { GemInfo } from "./use-gem-queue";

/** Uma troca com o que se faz com ela durante o jogo: copiar o nome e marcar que já trocou. */
defineProps<{
  line: GemLine;
  gem: Pick<GemInfo, "cutName" | "english">;
  mark?: SwapMark;
  /** O nível da gema bruta; sem ele, quem usa já diz em outro lugar. */
  level?: string;
  /** De que habilidade é, quando a lista mistura várias. */
  skill?: string;
  size?: "big";
  selected?: boolean;
  /** Com ação, a linha inteira escolhe a troca. */
  act?: string;
}>();
const emit = defineEmits<{ (e: "pick"): void }>();
</script>

<style scoped>
.ext-gemrow {
  display: flex;
  align-items: center;
  gap: var(--ext-space-3);
  min-height: 2.5rem;
  padding: var(--ext-space-2) var(--ext-space-3);
}
.ext-gemrow[data-size="big"] {
  min-height: 3.5rem;
}
.ext-gemrow[data-selected] {
  background: var(--ext-selected);
}
.ext-gemrow:has(> button.ext-gemline:hover):not([data-selected]) {
  background: var(--ext-hover);
}
/* Marcada: a linha recua e só o "Desfazer" continua aceso. */
.ext-gemrow[data-waiting] > :not(.ext-swap) {
  opacity: var(--ext-dim);
}
.ext-gemrow__skill {
  color: var(--ext-ink);
}
.ext-gemrow__level {
  flex: none;
  min-width: 2rem;
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
  text-align: end;
  white-space: nowrap;
}
/* Guarda o lugar: sem nada para copiar, a coluna não anda. */
.ext-gemrow__copy {
  flex: none;
  min-width: var(--ext-control-sm);
}
</style>
