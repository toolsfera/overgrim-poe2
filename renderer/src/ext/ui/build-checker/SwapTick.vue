<template>
  <ExtTick
    class="ext-swap"
    :data-tick="JSON.stringify(mark)"
    :data-undo="waiting || undefined"
    :icon="waiting ? 'undo' : 'check'"
    :on="waiting"
    :label="t(waiting ? 'undo.button' : 'build_checker.gems.swapped')"
    @click="toggleSwap(mark)"
  />
</template>

<script lang="ts">
export default { name: "ExtSwapTick" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import { ExtTick } from "../components";
import { useExtI18n } from "../i18n";
import { isSwapPending, toggleSwap, type SwapMark } from "./gem-swaps-store";

/**
 * "Já troquei": quadradinho vazio, porque com o visto parecia feito. Clicado, vira "Desfazer" por 5
 * segundos, com uma linha que encurta até a troca sair da lista.
 */
const props = defineProps<{ mark: SwapMark }>();
const { t } = useExtI18n();
const waiting = computed(() => isSwapPending(props.mark));
</script>

<style scoped>
.ext-swap {
  position: relative;
}
.ext-swap[data-undo] {
  border-color: var(--ext-gold);
  color: var(--ext-gold);
}
.ext-swap[data-undo]::after {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  height: 2px;
  background: var(--ext-gold);
  content: "";
  transform-origin: left;
  animation: ext-swap-time 5s linear forwards;
}
@keyframes ext-swap-time {
  to {
    transform: scaleX(0);
  }
}
</style>
