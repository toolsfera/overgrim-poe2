import {
  computed,
  inject,
  shallowRef,
  watch,
  type ComputedRef,
  type InjectionKey,
} from "vue";
import {
  defaultAddonSettings,
  type AppearanceSettings,
} from "@ipc/ext/addon-settings";
import { PIECE_IDS } from "@ipc/ext/pieces";
import type { SkinId } from "@ipc/ext/skins";
import { getSkin, skinCssVars } from "../../core/skins/skins";

const DEFAULT_APPEARANCE = defaultAddonSettings().appearance;

const appearanceSource = shallowRef<() => AppearanceSettings>(
  () => DEFAULT_APPEARANCE,
);

function saved(): AppearanceSettings {
  try {
    return appearanceSource.value();
  } catch {
    return DEFAULT_APPEARANCE;
  }
}

/** O que está salvo. O que se mexe em Configurações → Skins aparece só na amostra (SkinSample.vue). */
const active = computed(saved);

export const activeSkinId = computed<SkinId>(() => active.value.skin);
/** A opção de cada peça visual (ipc/ext/pieces.ts). */
export const activePieces = computed(() => active.value.pieces);

/** A aparência de uma amostra, para o que é lido em código (ícones e moldura) e não no CSS. */
export const SAMPLE_KEY: InjectionKey<ComputedRef<AppearanceSettings>> =
  Symbol("ext-skin-sample");
export const useAppearance = () => inject(SAMPLE_KEY, active);

export function applySkinToDocument(
  skinId: SkinId,
  textureOpacity = DEFAULT_APPEARANCE.textureOpacity,
): void {
  if (typeof document === "undefined") {
    return;
  }

  const root = document.documentElement;
  const skin = getSkin(skinId);
  const vars = skinCssVars(skin);

  for (const [name, value] of Object.entries(vars)) {
    root.style.setProperty(name, value);
  }

  root.style.setProperty("--ext-texture-opacity", `${textureOpacity}%`);
  root.dataset.extSkin = skinId;
  root.dataset.extMode = skin.mode ?? "dark";
}

export function installSkinWatcher(
  getAppearance: () => AppearanceSettings,
): () => void {
  appearanceSource.value = getAppearance;
  return watch(
    active,
    ({ skin, textureOpacity, fadeMs, pieces }) => {
      applySkinToDocument(skin, textureOpacity);
      const root = document.documentElement;
      root.style.setProperty("--ext-fade", `${fadeMs}ms`);

      for (const id of PIECE_IDS) {
        root.setAttribute(`data-ext-${id}`, pieces[id]);
      }
    },
    { immediate: true },
  );
}
