import { computed, type Ref } from "vue";
import { AppConfig } from "../../adapters/ee2/config";
import { getAddonSettings } from "../../adapters/ee2-config/addon-settings";
import { useExtI18n } from "../i18n";
import { priceKey } from "./price-key";
import type { TourStep } from "./tour-steps";

/** O texto e a dica do passo, já com as teclas desta pessoa. */
export function useTourText(step: Readonly<Ref<TourStep | undefined>>) {
  const { t } = useExtI18n();

  /** Um texto do passo, com as teclas de verdade desta pessoa em destaque. */
  function withKeys(part: "text" | "tip"): { text: string; key?: boolean }[] {
    if (!step.value) {
      return [];
    }

    const config = AppConfig();
    const keys: Record<string, string> = {
      overlay: config.overlayKey,
      price: priceKey(),
      craft: getAddonSettings(config).craftLog.hotkey ?? "",
    };
    const marks = Object.fromEntries(
      Object.keys(keys).map((name) => [name, `\u0000${name}\u0000`]),
    );
    return t(`tour.step.${step.value.id}.${part}`, marks)
      .split("\u0000")
      .map((piece, i) =>
        i % 2 ? { text: keys[piece], key: true } : { text: piece },
      )
      .filter((piece) => piece.text);
  }

  const text = computed(() => withKeys("text"));
  const tip = computed(() => withKeys("tip"));

  return { text, tip };
}
