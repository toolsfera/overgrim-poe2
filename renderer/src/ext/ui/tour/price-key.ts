import { AppConfig } from "../../adapters/ee2/config";
import type { PriceCheckWidget } from "../../adapters/ee2/overlay";

/** A tecla que abre o item: a da janela que fica aberta, ou a da que some sozinha. */
export function priceKey(): string {
  const price = AppConfig<PriceCheckWidget>("price-check");
  return (
    price?.hotkeyLocked ??
    (price?.hotkey ? `${price.hotkeyHold} + ${price.hotkey}` : "Ctrl + D")
  );
}
