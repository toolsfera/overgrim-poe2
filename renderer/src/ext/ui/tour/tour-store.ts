import { ref } from "vue";
import { AppConfig, saveConfig } from "@/web/Config";
import {
  getAddonSettings,
  setAddonSettings,
} from "../../adapters/ee2-config/addon-settings";

/** O passo do tour de apresentação; `null` com ele fechado. */
export const tourStep = ref<number | null>(null);

/** Passa por todas as janelas; sem isto, só pelo essencial. */
export const tourFull = ref(false);

export function startTour(): void {
  tourFull.value = false;
  tourStep.value = 0;
}

/** Terminou ou pulou: não abre mais sozinho. O botão de ajuda do menu abre de novo. */
export function endTour(): void {
  tourStep.value = null;
  const settings = getAddonSettings(AppConfig());
  if (settings.tourSeen) return;
  setAddonSettings(AppConfig(), { ...settings, tourSeen: true });
  saveConfig();
}
