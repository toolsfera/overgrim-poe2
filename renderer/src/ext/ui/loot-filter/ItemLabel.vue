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
      <svg
        v-if="visuals.minimapIcon"
        class="ext-lf-label__icon"
        :style="{ '--mark': iconColor }"
        :width="iconSize"
        :height="iconSize"
        viewBox="-1 -1 14 14"
        role="img"
        :aria-label="minimapTitle"
        :title="minimapTitle"
      >
        <defs>
          <radialGradient :id="`${uid}-hl`" cx="35%" cy="28%" r="70%">
            <stop offset="0" stop-color="#fff" stop-opacity="0.75" />
            <stop offset="0.45" stop-color="#fff" stop-opacity="0.12" />
            <stop offset="1" stop-color="#000" stop-opacity="0.35" />
          </radialGradient>
        </defs>
        <g
          v-for="layer in iconLayers"
          :key="layer"
          :fill="layer === 'base' ? iconColor : `url(#${uid}-hl)`"
          :stroke="layer === 'base' ? 'rgba(0,0,0,0.85)' : 'none'"
          stroke-width="0.9"
          stroke-linejoin="round"
        >
          <circle
            v-if="visuals.minimapIcon.shape === 'Circle'"
            cx="6"
            cy="6"
            r="5.5"
          />
          <path
            v-else-if="SHAPE_PATHS[visuals.minimapIcon.shape]"
            :d="SHAPE_PATHS[visuals.minimapIcon.shape]"
          />
          <polygon
            v-else
            :points="
              SHAPE_POINTS[visuals.minimapIcon.shape] ?? SHAPE_POINTS.Square
            "
          />
        </g>
      </svg>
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
        <ExtIcon name="sound" />
        {{ visuals.sound.id }}
      </button>
    </span>
  </span>
</template>

<script lang="ts">
let instances = 0;
</script>

<script setup lang="ts">
import ExtIcon from "../components/ExtIcon.vue";
import { computed } from "vue";
import type { FilterVisuals } from "../../core/loot-filter/types";
import { useExtI18n } from "../i18n";
import {
  cssColorOf,
  rgbaCss,
  SHAPE_PATHS,
  SHAPE_POINTS,
} from "./loot-filter-options";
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

// Ids de gradiente únicos por instância (o SVG inline compartilha o documento).
const uid = `lf-mark-${++instances}`;
const iconLayers = ["base", "shine"] as const;
const hasMarks = computed(
  () =>
    !!(
      props.visuals.minimapIcon ||
      props.visuals.effect ||
      props.visuals.sound
    ),
);
const beamColor = computed(() => cssColorOf(props.visuals.effect?.color ?? ""));

// Prévia em escala: tamanho 28 do jogo = 18px, 36 = 23px (teto), sem tamanho = 18px.
const PREVIEW_PX_PER_SIZE = 18 / 28;
const PREVIEW_MAX_PX = 23;

function previewFontPx(size: number | undefined): number {
  if (!size) return 18;
  return Math.min(PREVIEW_MAX_PX, Math.round(size * PREVIEW_PX_PER_SIZE));
}

const boxStyle = computed(() => {
  const v = props.visuals;
  const style: Record<string, string> = {
    "--label-size": `${previewFontPx(v.fontSize)}px`,
  };
  const bg = rgbaCss(v.backgroundColor);
  if (bg) style.background = bg;
  const color = rgbaCss(v.textColor);
  if (color) style.color = color;
  const border = rgbaCss(v.borderColor);
  if (border) style.border = `1px solid ${border}`;
  return style;
});

const iconSize = computed(() => {
  const size = props.visuals.minimapIcon?.size ?? 1;
  return size === 0 ? 18 : size === 1 ? 15 : 12;
});
const iconColor = computed(() =>
  cssColorOf(props.visuals.minimapIcon?.color ?? ""),
);

const minimapTitle = computed(() => {
  const icon = props.visuals.minimapIcon;
  if (!icon) return "";
  return t("loot_filter_tabs.label.minimap", {
    size: t(`loot_filter_tabs.sizes.s${icon.size}`),
    color: t(`loot_filter_tabs.colors.${icon.color}`),
    shape: t(`loot_filter_tabs.shapes.${icon.shape}`),
  });
});
const beamTitle = computed(() => {
  const effect = props.visuals.effect;
  if (!effect) return "";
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
  padding: 1px 6px;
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
  padding-inline: 4px;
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
  padding: 2px var(--ext-space-2);
  border: 1px solid var(--ext-line);
  border-radius: 2px;
  background: rgb(0 0 0 / 45%);
}
.ext-lf-label__icon,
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
