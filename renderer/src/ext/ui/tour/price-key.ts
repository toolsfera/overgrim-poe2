import { AppConfig } from "@/web/Config";
import type { PriceCheckWidget } from "@/web/overlay/widgets";

/** A tecla que abre o item: a da janela que fica aberta, ou a da que some sozinha. */
export function priceKey(): string {
  const price = AppConfig<PriceCheckWidget>("price-check");
  return (
    price?.hotkeyLocked ??
    (price?.hotkey ? `${price.hotkeyHold} + ${price.hotkey}` : "Ctrl + D")
  );
}
