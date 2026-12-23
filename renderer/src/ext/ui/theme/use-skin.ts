import { computed, shallowRef, watch } from "vue";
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
/** Enquanto se mexe em Configurações → Skins, vale o que está na tela, sem salvar. */
const preview = shallowRef<AppearanceSettings | null>(null);

function saved(): AppearanceSettings {
  try {
    return appearanceSource.value();
  } catch {
    return DEFAULT_APPEARANCE;
  }
}

const active = computed(() => preview.value ?? saved());

export const savedSkinId = computed<SkinId>(() => saved().skin);
export const activeSkinId = computed<SkinId>(() => active.value.skin);
export const activeOrnateFrames = computed(() => active.value.ornateFrames);
export const activeTextureOpacity = computed(() => active.value.textureOpacity);
/** A opção de cada peça visual (ipc/ext/pieces.ts). */
export const activePieces = computed(() => active.value.pieces);

export function setSkinPreview(appearance: AppearanceSettings): void {
  preview.value = appearance;
}

export function clearSkinPreview(): void {
  preview.value = null;
}

export function applySkinToDocument(
  skinId: SkinId,
  textureOpacity = DEFAULT_APPEARANCE.textureOpacity,
): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const vars = skinCssVars(getSkin(skinId));
  for (const [name, value] of Object.entries(vars)) {
    root.style.setProperty(name, value);
  }
  root.style.setProperty("--ext-texture-opacity", `${textureOpacity}%`);
  root.dataset.extSkin = skinId;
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
      for (const id of PIECE_IDS)
        root.setAttribute(`data-ext-${id}`, pieces[id]);
    },
    { immediate: true },
  );
}
