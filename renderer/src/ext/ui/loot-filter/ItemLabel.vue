<template>
  <span class="ext-lf-label" :class="{ 'ext-lf-label--ground': ground }">
    <span
      class="ext-lf-label__box"
      :class="{ 'ext-lf-label__box--hidden': hidden }"
      :style="boxStyle"
      :title="hidden ? t('loot_filter_tabs.label.hidden') : text"
      >{{ text }}</span
    >
    <span v-if="hasMarks && !ground" class="ext-lf-label__marks">
      <MapGlyph
        v-if="visuals.minimapIcon"
        :icon="visuals.minimapIcon"
        :label="minimapTitle"
      />
      <svg
        v-if="visuals.effect"
        class="ext-lf-label__beam"
        :class="{ 'ext-lf-label__beam--temp': visuals.effect.temp }"
        :style="{ '--mark': beamColor }"
        width="10"
        height="20"
        viewBox="0 0 10 20"
        role="img"
        :aria-label="beamTitle"
        :title="beamTitle"
      >
        <defs>
          <linearGradient :id="`${uid}-beam`" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" :stop-color="beamColor" stop-opacity="1" />
            <stop offset="0.7" :stop-color="beamColor" stop-opacity="0.45" />
            <stop offset="1" :stop-color="beamColor" stop-opacity="0" />
          </linearGradient>
        </defs>
        <rect
          :x="visuals.effect.temp ? 3.5 : 3"
          :y="visuals.effect.temp ? 7 : 0"
          :width="visuals.effect.temp ? 3 : 4"
          :height="visuals.effect.temp ? 11 : 18"
          :fill="`url(#${uid}-beam)`"
        />
        <rect x="4.4" y="2" width="1.2" height="16" fill="#fff" opacity="0.5" />
        <ellipse cx="5" cy="18" rx="4.5" ry="1.6" :fill="beamColor" />
      </svg>
      <button
        v-if="visuals.sound"
        type="button"
        class="ext-lf-label__sound"
        :title="soundTitle"
        :aria-label="soundTitle"
        @click.stop="
          playAlertPreview(visuals.sound.id, visuals.sound.volume, soundType)
        "
      >
        <AppIcon name="sound" />
        {{ visuals.sound.id }}
      </button>
    </span>
  </span>
</template>

<script lang="ts">
let instances = 0;
</script>

<script setup lang="ts">
import AppIcon from "../components/ui/AppIcon.vue";
import { computed } from "vue";
import type { FilterVisuals } from "../../core/loot-filter/types";
import { useExtI18n } from "../i18n";
import { cssColorOf, rgbaCss } from "./loot-filter-options";
import MapGlyph from "./MapGlyph.vue";
import { playAlertPreview } from "./sound-preview";

const props = defineProps<{
  visuals: FilterVisuals;
  text: string;
  /** `$type` do bloco: no tier S escolhe o som da categoria. */
  soundType?: string | null;
  hidden?: boolean;
  ground?: boolean;
}>();

const { t } = useExtI18n();

/**
 * Ids de gradiente únicos por instância (o SVG inline compartilha o documento).
 */
const uid = `lf-mark-${++instances}`;
const hasMarks = computed(
  () =>
    !!(
      props.visuals.minimapIcon ||
      props.visuals.effect ||
      props.visuals.sound
    ),
);
const beamColor = computed(() => cssColorOf(props.visuals.effect?.color ?? ""));

/**
 * Prévia em escala: tamanho 28 do jogo = 18px, 36 = 23px (teto), sem tamanho =
 * 18px.
 */
const PREVIEW_PX_PER_SIZE = 18 / 28;
const PREVIEW_MAX_PX = 23;

function previewFontPx(size: number | undefined): number {
  if (!size) {
    return 18;
  }

  return Math.min(PREVIEW_MAX_PX, Math.round(size * PREVIEW_PX_PER_SIZE));
}

const boxStyle = computed(() => {
  const visuals = props.visuals;
  const style: Record<string, string> = {
    "--label-size": `${previewFontPx(visuals.fontSize)}px`,
  };
  const background = rgbaCss(visuals.backgroundColor);

  if (background) {
    style.background = background;
  }

  const color = rgbaCss(visuals.textColor);

  if (color) {
    style.color = color;
  }

  const border = rgbaCss(visuals.borderColor);

  if (border) {
    style.border = `1px solid ${border}`;
  }

  return style;
});

const minimapTitle = computed(() => {
  const icon = props.visuals.minimapIcon;

  if (!icon) {
    return "";
  }

  return t("loot_filter_tabs.label.minimap", {
    size: t(`loot_filter_tabs.sizes.s${icon.size}`),
    color: t(`loot_filter_tabs.colors.${icon.color}`),
    shape: t(`loot_filter_tabs.shapes.${icon.shape}`),
  });
});
const beamTitle = computed(() => {
  const effect = props.visuals.effect;

  if (!effect) {
    return "";
  }

  return t(
    effect.temp
      ? "loot_filter_tabs.label.beam_temp"
      : "loot_filter_tabs.label.beam",
    { color: t(`loot_filter_tabs.colors.${effect.color}`) },
  );
});
const soundTitle = computed(() => {
  const sound = props.visuals.sound;
  return sound ? t("loot_filter_tabs.label.sound", sound) : "";
});
</script>

<style scoped>
.ext-lf-label {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-2);
  max-width: 100%;
}
.ext-lf-label__box {
  display: inline-block;
  padding: 0 var(--ext-space-2);
  background: rgba(0, 0, 0, 0.75);
  color: #c8c8c8;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  line-height: 1.3;
  font-size: var(--label-size);
  box-sizing: border-box;
}
.ext-lf-label--ground .ext-lf-label__box {
  padding-inline: var(--ext-space-1);
  font-size: min(var(--label-size), var(--ground-label-max, 16px));
  max-width: 100%;
  box-shadow: 0 1px 4px #000;
}
.ext-lf-label__box--hidden {
  opacity: 0.45;
  text-decoration: line-through;
}
.ext-lf-label__marks {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-2);
  flex: none;
  min-height: 24px;
  padding: var(--ext-space-1) var(--ext-space-2);
  border: 1px solid var(--ext-line);
  border-radius: 2px;
  background: rgb(0 0 0 / 45%);
}
.ext-lf-label__beam {
  display: block;
  overflow: visible;
  filter: drop-shadow(0 0 2px var(--mark));
}
.ext-lf-label__beam--temp {
  opacity: 0.7;
}
.ext-lf-label__sound {
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-1);
  color: var(--ext-muted);
  font-size: 0.8em;
}
.ext-lf-label__sound:hover {
  color: var(--ext-gold);
}
</style>
