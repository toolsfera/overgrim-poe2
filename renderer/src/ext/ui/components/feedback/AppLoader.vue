<template>
  <div
    class="ext-loader"
    :class="{ 'ext-loader--compact': compact }"
    role="status"
    aria-live="polite"
  >
    <div class="ext-loader__stage" aria-hidden="true">
      <span class="ext-loader__ring" />
      <img class="ext-loader__emote" :src="emoteUrl" alt="" />
    </div>
    <p v-if="cleanLabel" class="ext-loader__label">
      <span>{{ cleanLabel }}</span>
      <span class="ext-loader__dots" aria-hidden="true">
        <i>.</i><i>.</i><i>.</i>
      </span>
    </p>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { skinMemeUrl } from "../../../core/skins/skins";
import { activeSkinId } from "../../theme/use-skin";

/**
 * Loader característico do Overgrim: o Encapuzado girando dentro do aro rúnico. Anda mesmo com as
 * animações desligadas no Windows: parado, parece que o app travou. Fica sempre no centro do espaço
 * onde aparece: ocupa a sobra de um pai flex ou grid.
 */
const props = withDefaults(
  defineProps<{
    label?: string;
    compact?: boolean;
  }>(),
  { label: undefined, compact: false },
);

const cleanLabel = computed(() =>
  props.label?.replace(/(?:\.\.\.|…)+\s*$/, "").trim(),
);

const emoteUrl = computed(() =>
  skinMemeUrl(activeSkinId.value, "almost-perfect"),
);
</script>

<style scoped>
.ext-loader {
  box-sizing: border-box;
  display: grid;
  flex: 1 1 auto;
  place-items: center;
  place-self: stretch;
  align-content: center;
  width: 100%;
  gap: var(--ext-space-3);
  min-height: 12rem;
  padding: var(--ext-space-4);
  color: var(--ext-muted);
  text-align: center;
}
.ext-loader--compact {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--ext-space-2);
  min-height: 0;
  padding: var(--ext-space-4) 0;
}
.ext-loader__stage {
  position: relative;
  display: grid;
  place-items: center;
  width: 4.75rem;
  height: 4.75rem;
  flex-shrink: 0;
}
.ext-loader--compact .ext-loader__stage {
  width: 2.35rem;
  height: 2.35rem;
}
.ext-loader__ring {
  position: absolute;
  inset: 0;
  border: 2px solid color-mix(in srgb, var(--ext-gold) 20%, var(--ext-line));
  border-top-color: var(--ext-gold);
  border-right-color: var(--ext-glow);
  border-radius: 50%;
  box-shadow: 0 0 14px color-mix(in srgb, var(--ext-glow) 18%, transparent);
  animation: ext-loader-spin 1.35s linear infinite;
}
.ext-loader__emote {
  width: 3.45rem;
  height: 3.45rem;
  object-fit: contain;
  filter: drop-shadow(0 2px 6px rgb(0 0 0 / calc(0.75 * var(--ext-shade))));
  animation: ext-loader-wobble 1.6s ease-in-out infinite;
}
.ext-loader--compact .ext-loader__emote {
  width: 1.7rem;
  height: 1.7rem;
}
.ext-loader__label {
  display: inline-flex;
  align-items: baseline;
  margin: 0;
  color: var(--ext-muted);
  font-family: var(--ext-font-display);
  font-size: var(--ext-text-md);
  letter-spacing: 0.02em;
}
.ext-loader--compact .ext-loader__label {
  font-family: var(--ext-font-body);
  font-size: var(--ext-text-sm);
}
.ext-loader__dots i {
  font-style: normal;
  opacity: 0.25;
  animation: ext-loader-dot 1.2s ease-in-out infinite;
}
.ext-loader__dots i:nth-child(2) {
  animation-delay: 0.2s;
}
.ext-loader__dots i:nth-child(3) {
  animation-delay: 0.4s;
}
@keyframes ext-loader-spin {
  to {
    transform: rotate(1turn);
  }
}
@keyframes ext-loader-wobble {
  0%,
  100% {
    transform: rotate(-9deg) translateY(1px);
  }
  25% {
    transform: rotate(3deg) translateY(-3px);
  }
  50% {
    transform: rotate(9deg) translateY(1px);
  }
  75% {
    transform: rotate(-3deg) translateY(-2px);
  }
}
@keyframes ext-loader-dot {
  0%,
  100% {
    opacity: 0.2;
  }
  50% {
    opacity: 1;
  }
}
</style>
