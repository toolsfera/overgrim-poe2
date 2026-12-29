import { TRADE_TAG_TO_REF } from "@/assets/data";
import { usePoeninja } from "@/web/background/Prices";

/**
 * Preço de um anúncio em divines, para comparar anúncios em moedas diferentes.
 * `undefined` quando a moeda não tem cotação; ordenando, esse anúncio vai para o fim.
 */
export function listingDivines(
  amount: number,
  currency: string,
): number | undefined {
  const ninja = usePoeninja();

  // Lê a taxa para refazer a conta quando os preços chegam. Sem cotação nenhuma, nem o
  // divine conta: compararia só parte dos anúncios.
  if (!ninja.xchgRate.value || !(amount > 0)) {
    return undefined;
  }

  if (currency === "divine") {
    return amount;
  }

  const name = TRADE_TAG_TO_REF.get(currency);

  if (!name) {
    return undefined;
  }

  const each = ninja.findPriceByQuery({ ns: "ITEM", name })?.primaryValue;
  return each ? each * amount : undefined;
}
