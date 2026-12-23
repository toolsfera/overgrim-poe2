<template>
  <div class="lf-visual__editor">
    <label class="lf-visual__field">
      <span>{{ t("loot_filter_tabs.editor.font_size") }}</span>
      <ExtInput
        class="lf-visual__num"
        type="number"
        min="1"
        max="45"
        :model-value="visuals.fontSize ?? 32"
        @change="onFontSize"
      />
    </label>
    <div class="lf-visual__presets">
      <span>{{ t("loot_filter_tabs.editor.presets") }}</span>
      <button
        v-for="p in LABEL_PRESETS"
        :key="p.id"
        type="button"
        class="lf-visual__preset"
        :style="presetStyle(p)"
        :title="t(`loot_filter_tabs.presets.${p.id}`)"
        :aria-label="t(`loot_filter_tabs.presets.${p.id}`)"
        @click="applyPreset(p)"
      >
        Aa
      </button>
    </div>
    <label v-for="c in COLOR_FIELDS" :key="c.field" class="lf-visual__field">
      <span>{{ t(`loot_filter_tabs.editor.${c.label}`) }}</span>
      <input
        type="color"
        class="lf-visual__color"
        :value="rgbaToHex(visuals[c.field])"
        @input="onColor(c.field, $event)"
      />
    </label>
    <ExtCheckbox
      class="lf-visual__field"
      :title="t('loot_filter_tabs.editor.no_border_hint')"
      :model-value="noBorder"
      @update:model-value="onNoBorder"
      ><span>{{ t("loot_filter_tabs.editor.no_border") }}</span></ExtCheckbox
    >

    <div class="lf-visual__group">
      <span>{{ t("loot_filter_tabs.editor.sound") }}</span>
      <ExtSelect :model-value="visuals.sound?.id ?? 0" @change="onSoundId">
        <option :value="0">{{ t("loot_filter_tabs.editor.none") }}</option>
        <option v-for="id in SOUND_IDS" :key="id" :value="id">
          {{ id }}
        </option>
      </ExtSelect>
      <template v-if="visuals.sound">
        <ExtButton
          class="lf-visual__play"
          @click="
            playAlertPreview(visuals.sound.id, visuals.sound.volume, soundType)
          "
          icon="play"
          icon-only
          :label="t('loot_filter_tabs.editor.play')"
        />
        <span>{{ t("loot_filter_tabs.editor.volume") }}</span>
        <ExtInput
          class="lf-visual__num"
          type="number"
          min="0"
          max="300"
          :model-value="visuals.sound.volume"
          @change="onVolume"
        />
      </template>
    </div>

    <div class="lf-visual__group">
      <span>{{ t("loot_filter_tabs.editor.effect") }}</span>
      <ExtSelect
        :model-value="visuals.effect?.color ?? ''"
        @change="onEffectColor"
      >
        <option value="">{{ t("loot_filter_tabs.editor.none") }}</option>
        <option v-for="c in FILTER_COLORS" :key="c" :value="c">
          {{ t(`loot_filter_tabs.colors.${c}`) }}
        </option>
      </ExtSelect>
      <ExtCheckbox
        v-if="visuals.effect"
        :model-value="visuals.effect.temp"
        @update:model-value="onEffectTemp"
        ><span>{{ t("loot_filter_tabs.editor.temp") }}</span></ExtCheckbox
      >
    </div>

    <div class="lf-visual__group">
      <span>{{ t("loot_filter_tabs.editor.minimap") }}</span>
      <ExtSelect
        :model-value="visuals.minimapIcon ? 'on' : ''"
        :aria-label="t('loot_filter_tabs.editor.minimap')"
        @change="onMinimapToggle"
      >
        <option value="">{{ t("loot_filter_tabs.editor.none") }}</option>
        <option value="on">{{ t("loot_filter_tabs.editor.minimap") }}</option>
      </ExtSelect>
      <template v-if="visuals.minimapIcon">
        <ExtSelect
          :model-value="visuals.minimapIcon.size"
          :title="t('loot_filter_tabs.editor.size')"
          :aria-label="t('loot_filter_tabs.editor.size')"
          @change="onMinimap('size', $event)"
        >
          <option v-for="s in [0, 1, 2]" :key="s" :value="s">
            {{ t(`loot_filter_tabs.sizes.s${s}`) }}
          </option>
        </ExtSelect>
        <ExtSelect
          :model-value="visuals.minimapIcon.color"
          :title="t('loot_filter_tabs.editor.color')"
          :aria-label="t('loot_filter_tabs.editor.color')"
          @change="onMinimap('color', $event)"
        >
          <option v-for="c in FILTER_COLORS" :key="c" :value="c">
            {{ t(`loot_filter_tabs.colors.${c}`) }}
          </option>
        </ExtSelect>
        <ExtSelect
          :model-value="visuals.minimapIcon.shape"
          :title="t('loot_filter_tabs.editor.shape')"
          :aria-label="t('loot_filter_tabs.editor.shape')"
          @change="onMinimap('shape', $event)"
        >
          <option v-for="s in MINIMAP_SHAPES" :key="s" :value="s">
            {{ t(`loot_filter_tabs.shapes.${s}`) }}
          </option>
        </ExtSelect>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import type {
  FilterVisuals,
  VisualOverride,
} from "../../core/loot-filter/types";
import { ExtButton, ExtCheckbox, ExtInput, ExtSelect } from "../components";
import { useExtI18n } from "../i18n";
import {
  FILTER_COLORS,
  hexToRgba,
  isNoBorder,
  LABEL_PRESETS,
  type LabelPreset,
  MINIMAP_SHAPES,
  NO_BORDER,
  rgbaCss,
  rgbaToHex,
  SOUND_IDS,
} from "./loot-filter-options";
import { playAlertPreview } from "./sound-preview";

/** Fonte, cores, som, feixe e ícone de um rótulo: o mesmo editor nos tiers e nos destaques. */
const props = defineProps<{
  /** O visual como está agora, já com os ajustes. */
  visuals: FilterVisuals;
  /** `$type` do bloco: no tier S escolhe o som da categoria. */
  soundType?: string;
}>();
const emit = defineEmits<{
  (e: "change", patch: VisualOverride): void;
  /** Volta um campo para o que era sem o ajuste. */
  (e: "clear", field: keyof VisualOverride): void;
}>();

const { t } = useExtI18n();

type ColorField = "textColor" | "borderColor" | "backgroundColor";
const COLOR_FIELDS: { field: ColorField; label: string }[] = [
  { field: "textColor", label: "text_color" },
  { field: "borderColor", label: "border_color" },
  { field: "backgroundColor", label: "background_color" },
];

function visual(patch: VisualOverride) {
  emit("change", patch);
}

function onFontSize(e: Event) {
  const n = Math.round(Number((e.target as HTMLInputElement).value));
  if (Number.isFinite(n)) visual({ fontSize: Math.min(45, Math.max(1, n)) });
}

function onColor(field: ColorField, e: Event) {
  const hex = (e.target as HTMLInputElement).value;
  visual({ [field]: hexToRgba(hex, props.visuals[field]) });
}

const noBorder = computed(() => isNoBorder(props.visuals.borderColor));

function onNoBorder(on: boolean) {
  if (on) {
    visual({ borderColor: NO_BORDER });
  } else {
    emit("clear", "borderColor");
  }
}

function presetStyle(p: LabelPreset) {
  return {
    color: rgbaCss(p.text),
    background: rgbaCss(p.background),
    border: `1px solid ${rgbaCss(p.border)}`,
  };
}

/** Aplica texto, fundo e borda do preset; com "sem borda" marcado, a borda continua invisível. */
function applyPreset(p: LabelPreset) {
  visual({
    textColor: p.text,
    backgroundColor: p.background,
    borderColor: noBorder.value ? NO_BORDER : p.border,
  });
}

function onSoundId(e: Event) {
  const id = Number((e.target as HTMLSelectElement).value);
  visual({
    sound: id ? { id, volume: props.visuals.sound?.volume ?? 300 } : null,
  });
}

function onVolume(e: Event) {
  const sound = props.visuals.sound;
  if (!sound) return;
  const n = Math.round(Number((e.target as HTMLInputElement).value));
  if (Number.isFinite(n)) {
    visual({ sound: { id: sound.id, volume: Math.min(300, Math.max(0, n)) } });
  }
}

function onEffectColor(e: Event) {
  const color = (e.target as HTMLSelectElement).value;
  visual({
    effect: color ? { color, temp: props.visuals.effect?.temp ?? false } : null,
  });
}

function onEffectTemp(temp: boolean) {
  const effect = props.visuals.effect;
  if (effect) {
    visual({
      effect: {
        color: effect.color,
        temp,
      },
    });
  }
}

function onMinimapToggle(e: Event) {
  const on = (e.target as HTMLSelectElement).value === "on";
  visual({
    minimapIcon: on ? { size: 1, color: "White", shape: "Circle" } : null,
  });
}

function onMinimap(field: "size" | "color" | "shape", e: Event) {
  const icon = props.visuals.minimapIcon;
  if (!icon) return;
  const raw = (e.target as HTMLSelectElement).value;
  const next: NonNullable<FilterVisuals["minimapIcon"]> = { ...icon };
  if (field === "size") next.size = Number(raw) as 0 | 1 | 2;
  else next[field] = raw;
  visual({ minimapIcon: next });
}
</script>

<style scoped>
.lf-visual__editor {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-3);
  margin-top: var(--ext-space-2);
  padding: var(--ext-pad-row);
  background: var(--ext-well);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
}
.lf-visual__field,
.lf-visual__group {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-2);
  color: var(--ext-muted);
}
.lf-visual__num {
  width: 4.5rem;
}
.lf-visual__presets {
  display: flex;
  flex-wrap: wrap;
  flex-basis: 100%;
  align-items: center;
  gap: var(--ext-space-2);
  color: var(--ext-muted);
}
.lf-visual__preset {
  min-width: 2.25rem;
  padding: 2px var(--ext-space-2);
  font: inherit;
  font-weight: 600;
  line-height: 1.4;
  cursor: pointer;
}
.lf-visual__preset:hover,
.lf-visual__preset:focus-visible {
  outline: 2px solid var(--ext-accent, #fff);
  outline-offset: 1px;
}
.lf-visual__color {
  width: 2rem;
  height: 1.5rem;
  padding: 0;
  border: 1px solid var(--ext-field-line);
  background: none;
}
</style>
