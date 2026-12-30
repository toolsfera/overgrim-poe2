<template>
  <div
    class="ext-empty"
    :class="{ 'ext-empty--compact': compact }"
    role="status"
  >
    <img
      class="ext-empty__art"
      :class="
        scene === 'meme' ? 'ext-empty__art--meme' : 'ext-empty__art--relic'
      "
      :src="artUrl"
      alt=""
      :width="scene === 'meme' ? 256 : 960"
      :height="scene === 'meme' ? 256 : 400"
      decoding="async"
    />
    <div class="ext-empty__text">
      <p class="ext-empty__headline">
        {{ headline || t("empty_state.default_headline") }}
      </p>
      <p class="ext-empty__title">{{ title }}</p>
      <p v-if="description" class="ext-empty__desc">{{ description }}</p>
    </div>
    <div v-if="$slots.default" class="ext-empty__actions">
      <slot />
    </div>
  </div>
</template>

<script lang="ts">
export type EmptyScene =
  | "stash"
  | "price"
  | "search"
  | "craft"
  | "gems"
  | "uniques"
  | "highlights"
  | "session"
  | "scroll"
  | "campaign"
  | "lore"
  | "meme";

const RELIC_BY_SCENE: Record<Exclude<EmptyScene, "meme">, string> = {
  stash: "/images/ext/empty/vazio-bau.webp",
  price: "/images/ext/empty/vazio-balanca.webp",
  search: "/images/ext/empty/vazio-lanterna.webp",
  craft: "/images/ext/empty/vazio-martelo.webp",
  gems: "/images/ext/empty/vazio-gema.webp",
  uniques: "/images/ext/empty/vazio-coroa.webp",
  highlights: "/images/ext/empty/vazio-espada.webp",
  session: "/images/ext/empty/vazio-botas.webp",
  scroll: "/images/ext/empty/vazio-pergaminho.webp",
  campaign: "/images/ext/empty/vazio-bussola.webp",
  lore: "/images/ext/empty/vazio-grimorio.webp",
};

export default { name: "AppEmptyState" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import { skinMemeUrl } from "../../../core/skins/skins";
import { useExtI18n } from "../../i18n";
import { activeSkinId } from "../../theme/use-skin";

/** Estado vazio ou sem resultados no clima do painel do site: relíquia com máscara radial + frase + CTA. */
const props = withDefaults(
  defineProps<{
    scene?: EmptyScene;
    headline?: string;
    title: string;
    description?: string;
    compact?: boolean;
  }>(),
  { scene: "scroll" },
);

const { t } = useExtI18n();
const artUrl = computed(() =>
  props.scene === "meme"
    ? skinMemeUrl(activeSkinId.value, "empty")
    : RELIC_BY_SCENE[props.scene],
);
</script>

<style scoped>
.ext-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--ext-space-3);
  padding: 0 var(--ext-space-4) var(--ext-space-4);
  overflow: clip;
  border: 0;
  background: transparent;
  text-align: center;
}
.ext-empty--compact {
  gap: var(--ext-space-2);
  padding: 0 var(--ext-space-3) var(--ext-space-3);
}
.ext-empty__art {
  height: auto;
  object-fit: contain;
  pointer-events: none;
  user-select: none;
}
.ext-empty__art--relic {
  width: min(100%, 24rem);
  margin-block-end: calc(-1 * var(--ext-space-3));
  mask-image: radial-gradient(
    ellipse 60% 62% at 50% 50%,
    black 35%,
    transparent 98%
  );
}
.ext-empty--compact .ext-empty__art--relic {
  width: min(100%, 18rem);
  margin-block-end: calc(-1 * var(--ext-space-2));
}
.ext-empty__art--meme {
  width: 7.5rem;
  filter: drop-shadow(0 8px 18px rgb(0 0 0 / calc(0.55 * var(--ext-shade))));
}
.ext-empty--compact .ext-empty__art--meme {
  width: 5.5rem;
}
.ext-empty__text {
  display: flex;
  flex-direction: column;
  gap: var(--ext-space-1);
  max-width: 24rem;
}
.ext-empty__headline {
  margin: 0;
  color: var(--ext-gold);
  font: normal 1.35rem / 1.1 var(--ext-font-display);
}
.ext-empty--compact .ext-empty__headline {
  font-size: var(--ext-text-box);
}
.ext-empty__title {
  margin: 0;
  color: var(--ext-ink);
  font-weight: 600;
  font-size: var(--ext-text-md);
}
.ext-empty__desc {
  margin: 0;
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
  line-height: 1.4;
}
.ext-empty__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: var(--ext-space-2);
  margin-top: var(--ext-space-1);
}
</style>
