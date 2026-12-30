<template>
  <div class="lf-visual__editor">
    <label class="lf-visual__field">
      <span>{{ t("loot_filter_tabs.editor.font_size") }}</span>
      <AppInput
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
    <AppCheckbox
      class="lf-visual__field"
      :title="t('loot_filter_tabs.editor.no_border_hint')"
      :model-value="noBorder"
      @update:model-value="onNoBorder"
      ><span>{{ t("loot_filter_tabs.editor.no_border") }}</span></AppCheckbox
    >

    <div class="lf-visual__group">
      <span>{{ t("loot_filter_tabs.editor.sound") }}</span>
      <AppSelect :model-value="visuals.sound?.id ?? 0" @change="onSoundId">
        <option :value="0">{{ t("loot_filter_tabs.editor.none") }}</option>
        <option v-for="id in SOUND_IDS" :key="id" :value="id">
          {{ id }}
        </option>
      </AppSelect>
      <template v-if="visuals.sound">
        <SoundWave
          :sound="visuals.sound"
          :type="soundType"
          :label="t('loot_filter_tabs.editor.play')"
        />
        <span>{{ t("loot_filter_tabs.editor.volume") }}</span>
        <AppInput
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
      <AppSelect
        :model-value="visuals.effect?.color ?? ''"
        @change="onEffectColor"
      >
        <option value="">{{ t("loot_filter_tabs.editor.none") }}</option>
        <option v-for="c in FILTER_COLORS" :key="c" :value="c">
          {{ t(`loot_filter_tabs.colors.${c}`) }}
        </option>
      </AppSelect>
      <AppCheckbox
        v-if="visuals.effect"
        :model-value="visuals.effect.temp"
        @update:model-value="onEffectTemp"
        ><span>{{ t("loot_filter_tabs.editor.temp") }}</span></AppCheckbox
      >
    </div>

    <div class="lf-visual__group">
      <span>{{ t("loot_filter_tabs.editor.minimap") }}</span>
      <AppSelect
        :model-value="visuals.minimapIcon ? 'on' : ''"
        :aria-label="t('loot_filter_tabs.editor.minimap')"
        @change="onMinimapToggle"
      >
        <option value="">{{ t("loot_filter_tabs.editor.none") }}</option>
        <option value="on">{{ t("loot_filter_tabs.editor.minimap") }}</option>
      </AppSelect>
      <template v-if="visuals.minimapIcon">
        <AppSelect
          :model-value="visuals.minimapIcon.size"
          :title="t('loot_filter_tabs.editor.size')"
          :aria-label="t('loot_filter_tabs.editor.size')"
          @change="onMinimap('size', $event)"
        >
          <option v-for="s in [0, 1, 2]" :key="s" :value="s">
            {{ t(`loot_filter_tabs.sizes.s${s}`) }}
          </option>
        </AppSelect>
        <AppSelect
          :model-value="visuals.minimapIcon.color"
          :title="t('loot_filter_tabs.editor.color')"
          :aria-label="t('loot_filter_tabs.editor.color')"
          @change="onMinimap('color', $event)"
        >
          <option v-for="c in FILTER_COLORS" :key="c" :value="c">
            {{ t(`loot_filter_tabs.colors.${c}`) }}
          </option>
        </AppSelect>
        <AppSelect
          :model-value="visuals.minimapIcon.shape"
          :title="t('loot_filter_tabs.editor.shape')"
          :aria-label="t('loot_filter_tabs.editor.shape')"
          @change="onMinimap('shape', $event)"
        >
          <option v-for="s in MINIMAP_SHAPES" :key="s" :value="s">
            {{ t(`loot_filter_tabs.shapes.${s}`) }}
          </option>
        </AppSelect>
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
import { AppCheckbox, AppInput, AppSelect } from "../components";
import { useExtI18n } from "../i18n";
import {
  FILTER_COLORS,
  hexToRgba,
  isNoBorder,
  LABEL_PRESETS,
  type LabelPreset,
  NO_BORDER,
  rgbaCss,
  rgbaToHex,
  SOUND_IDS,
} from "./loot-filter-options";
import { MINIMAP_SHAPES } from "../../core/loot-filter/map-icons";
import SoundWave from "./SoundWave.vue";

/** Fonte, cores, som, feixe e ícone de um rótulo: o mesmo editor nos tiers e nos destaques. */
const props = defineProps<{
  /** O visual como está agora, já com os ajustes. */
  visuals: FilterVisuals;
  /** `$type` do bloco: no tier S escolhe o som da categoria. */
  soundType?: string;
}>();
const emit = defineEmits<{
  (event: "change", patch: VisualOverride): void;
  /** Volta um campo para o que era sem o ajuste. */
  (event: "clear", field: keyof VisualOverride): void;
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

function onFontSize(event: Event) {
  const value = Math.round(Number((event.target as HTMLInputElement).value));

  if (Number.isFinite(value)) {
    visual({ fontSize: Math.min(45, Math.max(1, value)) });
  }
}

function onColor(field: ColorField, event: Event) {
  const hex = (event.target as HTMLInputElement).value;
  visual({ [field]: hexToRgba(hex, props.visuals[field]) });
}

const noBorder = computed(() => isNoBorder(props.visuals.borderColor));

function onNoBorder(enabled: boolean) {
  if (enabled) {
    visual({ borderColor: NO_BORDER });
  } else {
    emit("clear", "borderColor");
  }
}

function presetStyle(preset: LabelPreset) {
  return {
    color: rgbaCss(preset.text),
    background: rgbaCss(preset.background),
    border: `1px solid ${rgbaCss(preset.border)}`,
  };
}

/** Aplica texto, fundo e borda do preset; com "sem borda" marcado, a borda continua invisível. */
function applyPreset(preset: LabelPreset) {
  visual({
    textColor: preset.text,
    backgroundColor: preset.background,
    borderColor: noBorder.value ? NO_BORDER : preset.border,
  });
}

function onSoundId(event: Event) {
  const id = Number((event.target as HTMLSelectElement).value);
  visual({
    sound: id ? { id, volume: props.visuals.sound?.volume ?? 300 } : null,
  });
}

function onVolume(event: Event) {
  const sound = props.visuals.sound;

  if (!sound) {
    return;
  }

  const value = Math.round(Number((event.target as HTMLInputElement).value));

  if (Number.isFinite(value)) {
    visual({
      sound: { id: sound.id, volume: Math.min(300, Math.max(0, value)) },
    });
  }
}

function onEffectColor(event: Event) {
  const color = (event.target as HTMLSelectElement).value;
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

function onMinimapToggle(event: Event) {
  const enabled = (event.target as HTMLSelectElement).value === "on";
  visual({
    minimapIcon: enabled ? { size: 1, color: "White", shape: "Circle" } : null,
  });
}

function onMinimap(field: "size" | "color" | "shape", event: Event) {
  const icon = props.visuals.minimapIcon;

  if (!icon) {
    return;
  }

  const raw = (event.target as HTMLSelectElement).value;
  const next: NonNullable<FilterVisuals["minimapIcon"]> = { ...icon };

  if (field === "size") {
    next.size = Number(raw) as 0 | 1 | 2;
  } else {
    next[field] = raw;
  }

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
  outline: 2px solid var(--ext-gold);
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
