<template>
  <div
    class="ext-skins__preview"
    :style="{
      '--preview-banner': `url('${skinBannerUrl(skin.id, 'item-quality')}')`,
    }"
  >
    <div class="ext-skins__preview-head">
      <img
        class="ext-skins__preview-emblem"
        :src="skinIconUrl(skin.id, 'bases')"
        alt=""
      />
      <div class="ext-skins__preview-meta">
        <span class="ext-skins__preview-kicker">{{
          t("settings.skins.preview_title")
        }}</span>
        <h3 class="ext-skins__preview-name">
          {{ t(`settings.skins.items.${skin.id}.name`) }}
        </h3>
        <p class="ext-skins__preview-tag">
          {{ t(`settings.skins.items.${skin.id}.tagline`) }}
        </p>
        <SkinSwatches :skin="skin" />
      </div>
    </div>

    <div class="ext-skins__icons">
      <AppItemSlot
        v-for="slug in PREVIEW_ICONS"
        :key="slug"
        size="2.5rem"
        :image="skinIconUrl(skin.id, slug)"
      />
    </div>

    <div class="ext-skins__memes-wrap">
      <span class="ext-skins__memes-label">{{
        t("settings.skins.memes_title")
      }}</span>
      <div class="ext-skins__memes">
        <figure
          v-for="slug in SKIN_MEME_SLUGS"
          :key="slug"
          class="ext-skins__meme"
        >
          <img :src="skinMemeUrl(skin.id, slug)" alt="" />
          <figcaption>
            {{ t(`settings.skins.memes.${memeKey(slug)}`) }}
          </figcaption>
        </figure>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  SKIN_MEME_SLUGS,
  type SkinIconSlug,
  type SkinMemeSlug,
} from "@ipc/ext/skins";
import {
  skinBannerUrl,
  skinIconUrl,
  skinMemeUrl,
  type SkinDefinition,
} from "../../core/skins/skins";
import { AppItemSlot } from "../components";
import { useExtI18n } from "../i18n";
import SkinSwatches from "./SkinSwatches.vue";

defineProps<{ skin: SkinDefinition }>();
const { t } = useExtI18n();

/** Amostra do pack de ícones na prévia da skin. */
const PREVIEW_ICONS: SkinIconSlug[] = [
  "build-checker",
  "gems",
  "essences",
  "mods-by-base",
  "stash-search",
  "omens",
  "lookup",
  "timer",
];

function memeKey(slug: SkinMemeSlug): string {
  return slug.replace(/-/g, "_");
}
</script>

<style scoped>
.ext-skins__preview {
  position: relative;
  overflow: hidden;
  border: 1px solid var(--ext-edge);
  border-radius: var(--ext-radius);
  background: var(--ext-bg);
}
.ext-skins__preview::before {
  content: "";
  position: absolute;
  inset: 0;
  background: var(--preview-banner) right top / auto 100% no-repeat;
  opacity: 0.42;
  mask-image: linear-gradient(to right, transparent 10%, #000 72%);
  pointer-events: none;
}
.ext-skins__preview-head {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--ext-space-3);
  padding: var(--ext-space-3);
}
.ext-skins__preview-emblem {
  width: 3.5rem;
  height: 3.5rem;
  flex: none;
  object-fit: contain;
  filter: drop-shadow(0 2px 6px rgb(0 0 0 / calc(0.8 * var(--ext-shade))));
}
.ext-skins__preview-meta {
  min-width: 0;
}
.ext-skins__preview-kicker {
  display: block;
  font-size: var(--ext-text-xs);
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--ext-muted);
}
.ext-skins__preview-name {
  margin: 0;
  font-family: var(--ext-font-display);
  font-size: 1.15rem;
  color: var(--ext-gold);
}
.ext-skins__preview-tag {
  margin: 0 0 var(--ext-space-1);
  font-size: 0.8125rem;
  color: var(--ext-ink);
  text-shadow: 0 1px 2px var(--ext-halo);
}
.ext-skins__icons {
  position: relative;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ext-space-1);
  padding: 0 var(--ext-space-3) var(--ext-space-3);
}
.ext-skins__memes-wrap {
  position: relative;
  padding: var(--ext-space-2) var(--ext-space-3) var(--ext-space-3);
  border-top: 1px solid color-mix(in srgb, var(--ext-line) 75%, transparent);
  background: color-mix(in srgb, var(--ext-panel) 84%, transparent);
}
.ext-skins__memes-label {
  display: block;
  margin-bottom: var(--ext-space-1);
  font-size: var(--ext-text-xs);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--ext-muted);
}
.ext-skins__memes {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: var(--ext-space-2);
}
.ext-skins__meme {
  margin: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--ext-space-1);
  padding: var(--ext-space-1);
  border-radius: var(--ext-radius);
  background: color-mix(in srgb, var(--ext-bg) 70%, transparent);
  border: 1px solid color-mix(in srgb, var(--ext-line) 80%, transparent);
}
.ext-skins__meme img {
  width: 3.25rem;
  height: 3.25rem;
  object-fit: contain;
}
.ext-skins__meme figcaption {
  font-size: var(--ext-text-xs);
  color: var(--ext-muted);
  text-align: center;
  line-height: 1.15;
}
@media (max-width: 720px) {
  .ext-skins__memes {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
</style>
