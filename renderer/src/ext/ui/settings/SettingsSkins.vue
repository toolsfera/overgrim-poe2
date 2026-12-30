<template>
  <div class="ext-theme ext-skins">
    <AppSection
      :title="t('settings.skins.title')"
      :intro="t('settings.skins.intro')"
      :dirty="appearanceChanged('skin')"
    >
      <div
        class="ext-skins__grid"
        role="radiogroup"
        :aria-label="t('settings.skins.title')"
      >
        <button
          v-for="skin in SKINS"
          :key="skin.id"
          type="button"
          role="radio"
          class="ext-skins__card"
          :class="{
            'ext-skins__card--active': addon.appearance.skin === skin.id,
          }"
          :aria-checked="addon.appearance.skin === skin.id"
          :style="skinCssVars(skin)"
          @click="selectSkin(skin.id)"
        >
          <span class="ext-skins__card-top">
            <img
              class="ext-skins__card-emblem"
              :src="skinIconUrl(skin.id, 'bases')"
              alt=""
            />
            <span class="ext-skins__card-name">
              {{ t(`settings.skins.items.${skin.id}.name`) }}
            </span>
            <img
              class="ext-skins__card-meme"
              :src="skinMemeUrl(skin.id, 'perfect')"
              alt=""
            />
          </span>
          <span class="ext-skins__card-tag">
            {{ t(`settings.skins.items.${skin.id}.tagline`) }}
          </span>
          <AppIcon
            v-if="addon.appearance.skin === skin.id"
            name="check"
            class="ext-skins__badge"
            :title="t('settings.skins.active_badge')"
          />
          <SkinSwatches :skin="skin" />
        </button>
      </div>

      <SkinSample class="ext-skins__sample" :appearance="only('skin')">
        <SkinPreview :skin="selectedSkin" />
      </SkinSample>

      <div class="ext-skins__option">
        <AppSwitch v-model="addon.appearance.ornateFrames"
          >{{ t("settings.skins.ornate_frames")
          }}<unsaved-dot :dirty="appearanceChanged('ornateFrames')"
        /></AppSwitch>
        <p class="ext-skins__hint">
          {{ t("settings.skins.ornate_frames_hint") }}
        </p>
        <SkinSample
          class="ext-skins__sample"
          :appearance="only('ornateFrames')"
        >
          <AppWindowFrame class="ext-skins__frame">
            <p>{{ t("settings.skins.fade_sample") }}</p>
          </AppWindowFrame>
        </SkinSample>

        <div class="ext-skins__slider">
          <label for="ext-skins-tex-opacity">
            {{ t("settings.skins.texture_opacity") }}
            <strong>{{ addon.appearance.textureOpacity }}%</strong>
            <unsaved-dot :dirty="appearanceChanged('textureOpacity')" />
          </label>
          <input
            id="ext-skins-tex-opacity"
            v-model.number="addon.appearance.textureOpacity"
            type="range"
            :min="TEXTURE_OPACITY_LIMITS.min"
            :max="TEXTURE_OPACITY_LIMITS.max"
            step="2"
          />
          <p class="ext-skins__hint">
            {{ t("settings.skins.texture_opacity_hint") }}
          </p>
          <SkinSample
            class="ext-skins__sample"
            :appearance="only('textureOpacity')"
          >
            <p class="ext-skins__texture">
              {{ t("settings.skins.fade_sample") }}
            </p>
          </SkinSample>
        </div>

        <div class="ext-skins__slider">
          <label for="ext-skins-fade">
            {{ t("settings.skins.fade") }}
            <strong>{{ fadeText }}</strong>
            <unsaved-dot :dirty="appearanceChanged('fadeMs')" />
          </label>
          <input
            id="ext-skins-fade"
            v-model.number="addon.appearance.fadeMs"
            type="range"
            :min="FADE_LIMITS.min"
            :max="FADE_LIMITS.max"
            step="25"
          />
          <p class="ext-skins__hint">{{ t("settings.skins.fade_hint") }}</p>
          <!-- A chave nova a cada mudança refaz o fade: dá para ver o tempo antes de salvar. -->
          <SkinSample
            :key="addon.appearance.fadeMs"
            class="ext-skins__sample"
            :appearance="only('fadeMs')"
          >
            <span class="ext-skins__fade ext-appear">{{
              t("settings.skins.fade_sample")
            }}</span>
          </SkinSample>
        </div>

        <div class="ext-skins__slider">
          <label for="ext-skins-edge-padding">
            {{ t("settings.skins.edge_padding") }}
            <strong>{{ addon.appearance.edgePadding }} px</strong>
            <unsaved-dot :dirty="appearanceChanged('edgePadding')" />
          </label>
          <input
            id="ext-skins-edge-padding"
            v-model.number="addon.appearance.edgePadding"
            type="range"
            :min="EDGE_PADDING_LIMITS.min"
            :max="EDGE_PADDING_LIMITS.max"
            step="5"
          />
          <p class="ext-skins__hint">
            {{ t("settings.skins.edge_padding_hint") }}
          </p>
          <!-- Um monitor em miniatura, com o respiro na mesma proporção de uma tela de 1920 px. -->
          <div
            class="ext-skins__monitor"
            :style="{
              padding: `${(addon.appearance.edgePadding / 1920) * 100}%`,
            }"
            aria-hidden="true"
          >
            <span />
          </div>
        </div>
      </div>
    </AppSection>

    <PiecesSection v-model="addon.appearance.pieces" :saved="saved" />
  </div>
</template>

<script lang="ts">
/** O menu da janela de configurações do EE2 usa `t(component.name)` como título. */
export default { name: "ext.settings.skins.name" };
</script>

<script setup lang="ts">
import { computed, reactive, watch } from "vue";
import type { SkinId } from "@ipc/ext/skins";
import type { Config } from "../../adapters/ee2/config";
import {
  FADE_LIMITS,
  readAddonSettings,
  EDGE_PADDING_LIMITS,
  TEXTURE_OPACITY_LIMITS,
  type AppearanceSettings,
} from "../../core/settings/addon-settings";
import {
  getSkin,
  SKINS,
  skinCssVars,
  skinIconUrl,
  skinMemeUrl,
} from "../../core/skins/skins";
import {
  getAddonSettings,
  setAddonSettings,
} from "../../adapters/ee2-config/addon-settings";
import { useExtI18n } from "../i18n";
import { originalOf } from "./unsaved/unsaved-store";
import { AppWindowFrame, AppIcon, AppSection, AppSwitch } from "../components";
import PiecesSection from "./PiecesSection.vue";
import SkinPreview from "./SkinPreview.vue";
import SkinSample from "./SkinSample.vue";
import SkinSwatches from "./SkinSwatches.vue";

const props = defineProps<{ config: Config }>();
const { t } = useExtI18n();

const addon = reactive(getAddonSettings(props.config));

watch(
  addon,
  (value) => {
    setAddonSettings(
      props.config,
      readAddonSettings(JSON.parse(JSON.stringify(value))),
    );
  },
  { deep: true },
);

const fadeText = computed(() =>
  addon.appearance.fadeMs
    ? `${addon.appearance.fadeMs} ms`
    : t("settings.skins.fade_off"),
);

const selectedSkin = computed(() => getSkin(addon.appearance.skin));

function selectSkin(id: SkinId) {
  addon.appearance.skin = id;
}

const before = computed(() => {
  const original = originalOf(props.config);
  return original ? getAddonSettings(original).appearance : null;
});

const opened: AppearanceSettings = JSON.parse(JSON.stringify(addon.appearance));
const saved = computed(() => before.value ?? opened);
/** O app como está salvo, com só esta opção trocada: cada exemplo mostra uma mudança. */
const only = (key: keyof AppearanceSettings): AppearanceSettings => ({
  ...saved.value,
  [key]: addon.appearance[key],
});

function appearanceChanged(key: keyof AppearanceSettings): boolean {
  if (!before.value) {
    return false;
  }

  return addon.appearance[key] !== before.value[key];
}
</script>

<style scoped>
.ext-skins__fade {
  justify-self: start;
  align-self: flex-start;
  margin-top: var(--ext-space-1);
  padding: var(--ext-pad-chip);
  border: 1px solid var(--ext-edge);
  border-radius: var(--ext-radius);
  background: var(--ext-panel);
}
.ext-skins {
  padding: var(--ext-space-2) var(--ext-space-4);
}
.ext-skins__sample {
  margin-top: var(--ext-space-2);
}
.ext-skins__frame {
  width: 100%;
  min-height: 9rem;
  display: grid;
  place-items: center;
}
.ext-skins__texture {
  min-height: 4rem;
  margin: 0;
}
.ext-skins__monitor {
  box-sizing: border-box;
  display: grid;
  width: 16rem;
  aspect-ratio: 16 / 9;
  border: 2px solid var(--ext-field-line);
  border-radius: var(--ext-radius);
  background: var(--ext-field);
}
.ext-skins__monitor > span {
  border: 1px solid var(--ext-edge);
  background: var(--ext-panel);
}
.ext-skins__grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--ext-space-2);
}
.ext-skins__card {
  position: relative;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  gap: var(--ext-space-1);
  padding: var(--ext-pad-row);
  text-align: left;
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-panel);
  color: var(--ext-ink);
  cursor: pointer;
}
.ext-skins__card::before {
  content: "";
  position: absolute;
  inset: 0;
  background: var(--ext-banner-build-checker) right center / cover no-repeat;
  opacity: 0.24;
  mask-image: linear-gradient(to right, transparent 0%, #000 80%);
  pointer-events: none;
}
.ext-skins__card:hover {
  border-color: var(--ext-edge-on);
}
.ext-skins__card--active {
  border-color: var(--ext-edge-on);
  box-shadow: 0 0 0 2px var(--ext-edge-on);
}
.ext-skins__card-top,
.ext-skins__card-tag {
  position: relative;
}
.ext-skins__card-top {
  display: flex;
  align-items: center;
  gap: var(--ext-space-1);
  min-width: 0;
}
.ext-skins__card-emblem {
  width: 1.5rem;
  height: 1.5rem;
  flex: none;
  object-fit: contain;
}
.ext-skins__card-meme {
  width: 2rem;
  height: 2rem;
  flex: none;
  margin-left: auto;
  object-fit: contain;
  filter: drop-shadow(0 1px 3px rgb(0 0 0 / calc(0.8 * var(--ext-shade))));
}
.ext-skins__card-name {
  font-family: var(--ext-font-display);
  font-size: 0.85rem;
  color: var(--ext-gold);
  line-height: 1.15;
}
/* No canto de baixo, na linha das cores: o nome fica com a largura toda. */
.ext-skins__badge {
  position: absolute;
  right: var(--ext-space-2);
  bottom: var(--ext-space-2);
  color: var(--ext-gold);
  font-size: 1rem;
}
.ext-skins__card-tag {
  font-size: var(--ext-text-xs);
  color: var(--ext-muted);
  line-height: 1.25;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.ext-skins__option {
  margin-top: var(--ext-space-3);
}
.ext-skins__slider {
  margin-top: var(--ext-space-3);
  display: grid;
  gap: var(--ext-space-1);
  max-width: 24rem;
}
.ext-skins__slider label {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
  font-size: 0.875rem;
  color: var(--ext-ink);
}
.ext-skins__slider strong {
  color: var(--ext-gold);
  font-weight: normal;
}
.ext-skins__slider input[type="range"] {
  accent-color: var(--ext-gold);
}
.ext-skins__hint {
  margin: var(--ext-space-1) 0 0;
  font-size: 0.8125rem;
  color: var(--ext-muted);
}
@media (max-width: 720px) {
  .ext-skins__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
