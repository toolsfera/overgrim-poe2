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
    />
    <span v-if="level !== undefined" class="ext-gemrow__level" :title="cutHint"
      ><img v-if="level && cutIcon" :src="cutIcon" alt="" draggable="false" />{{
        level
      }}</span
    >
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
  /** A gema bruta de onde ela sai, ao lado do nível. */
  cutIcon?: string;
  cutHint?: string;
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
  padding: var(--ext-space-2) var(--ext-space-3) var(--ext-space-2)
    var(--row-in, var(--ext-space-3));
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
.ext-gemrow__level {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: flex-end;
  gap: var(--ext-space-1);
  min-width: 2rem;
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
  white-space: nowrap;
}
.ext-gemrow__level img {
  width: 1.5rem;
  height: 1.5rem;
  object-fit: contain;
}
/* Guarda o lugar: sem nada para copiar, a coluna não anda. */
.ext-gemrow__copy {
  flex: none;
  min-width: var(--ext-control-sm);
}
</style>
