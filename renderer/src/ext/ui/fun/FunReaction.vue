<template>
  <div :class="`ext-fun ext-fun--${reaction.kind}`" role="note">
    <img class="ext-fun__art" :src="memeUrl" alt="" aria-hidden="true" />
    <div class="ext-fun__text">
      <p class="ext-fun__top">{{ caption("top") }}</p>
      <p class="ext-fun__bottom">{{ caption("bottom") }}</p>
    </div>
  </div>
</template>

<script lang="ts">
export default { name: "ExtFunReaction" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import type { Reaction } from "../../core/fun/reactions";
import { skinMemeUrl } from "../../core/skins/skins";
import { useExtI18n } from "../i18n";
import { activeSkinId } from "../theme/use-skin";

/** Cartão de "meme" para a estimativa de raros (modo zoeira, opcional). */
const props = defineProps<{ reaction: Reaction }>();
const { t } = useExtI18n();

const memeUrl = computed(() =>
  skinMemeUrl(activeSkinId.value, props.reaction.kind),
);

function caption(part: "top" | "bottom"): string {
  const { kind, variant, best, dud } = props.reaction;
  return t(`fun.${kind}.${variant}.${part}`, {
    best: best ?? "",
    dud: dud ?? "",
  });
}
</script>

<style scoped>
/* Linha compacta, sem moldura própria: não vira um cartão dentro do painel. */
.ext-fun {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
  margin-top: var(--ext-space-2);
  padding: var(--ext-space-1) var(--ext-space-2);
  background: color-mix(
    in srgb,
    oklch(from var(--ext-glow) var(--ext-tint)) 14%,
    transparent
  );
  border-radius: var(--ext-radius);
}
.ext-fun--perfect {
  background: color-mix(in srgb, var(--ext-gold) 14%, transparent);
}
.ext-fun__art {
  flex: none;
  width: 4.25rem;
  height: 4.25rem;
  object-fit: contain;
  filter: drop-shadow(0 2px 6px rgb(0 0 0 / calc(0.75 * var(--ext-shade))));
  animation: ext-fun-pop 0.28s cubic-bezier(0.2, 0.9, 0.3, 1.15);
}
.ext-fun__text {
  min-width: 0;
}
.ext-fun__top,
.ext-fun__bottom {
  margin: 0;
  line-height: 1.25;
}
.ext-fun__top {
  color: var(--ext-ink);
  font-size: 0.8125rem;
}
/* Legenda de meme: maiúsculas, branca, contorno preto. */
.ext-fun__bottom {
  color: #fff;
  font-family: var(--ext-font-display);
  font-size: 0.9375rem;
  text-transform: uppercase;
  text-shadow:
    -1px -1px 0 #000,
    1px -1px 0 #000,
    -1px 1px 0 #000,
    1px 1px 0 #000;
}
@keyframes ext-fun-pop {
  from {
    opacity: 0;
    transform: scale(0.84) translateY(4px);
  }
  to {
    opacity: 1;
    transform: scale(1) translateY(0);
  }
}
@media (prefers-reduced-motion: reduce) {
  .ext-fun__art {
    animation: none;
  }
}
</style>
