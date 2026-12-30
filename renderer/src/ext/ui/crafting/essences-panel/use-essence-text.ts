import type {
  EssenceEffect,
  EssenceSlot,
} from "../../../core/crafting/essences";
import { essenceEffectText } from "../../../adapters/ee2-data/crafting-text";
import { useExtI18n } from "../../i18n";

/** Peças e efeitos de essência escritos no idioma da tela. */
export function useEssenceText() {
  const { t } = useExtI18n();

  const slotList = (slots: readonly EssenceSlot[]) =>
    slots.map((slot) => t(`crafting.essences.slot.${slot}`)).join(", ");
  const effectText = (effects: EssenceEffect[]) =>
    effects
      .map(
        (effect) =>
          essenceEffectText(effect) || t("crafting.essences.special_text"),
      )
      .join(" / ");

  return { slotList, effectText };
}
