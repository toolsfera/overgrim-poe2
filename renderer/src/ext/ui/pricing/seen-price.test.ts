import { describe, expect, it, vi } from "vitest";
import type { ParsedItem } from "@/parser";
import {
  priceLevel,
  rememberSeenPrice,
  seenPrice,
  typicalPrice,
} from "./seen-price";

// 1 exaltado = 0,01 divine.
vi.mock("@/web/background/Prices", () => ({
  usePoeninja: () => ({ findPriceByQuery: () => ({ primaryValue: 0.01 }) }),
}));
vi.mock("../../adapters/ee2-data/listing-value", () => ({
  listingDivines: (amount: number, currency: string) =>
    currency === "exalted" ? amount * 0.01 : undefined,
}));

const item = (rawText: string) => ({ rawText }) as ParsedItem;
const exalted = (priceAmount: number) => ({
  priceAmount,
  priceCurrency: "exalted",
});

describe("preço visto no Ctrl+D", () => {
  it("usa o meio dos cinco mais baratos, sem cair na isca", () => {
    expect(typicalPrice([50, 1, 10, 12, 11, 900])).toBe(11);
    expect(typicalPrice([])).toBeUndefined();
  });

  it("guarda por item e ignora moeda sem cotação", () => {
    rememberSeenPrice(item("a"), [exalted(1), exalted(2), exalted(3)]);
    rememberSeenPrice(item("b"), [{ priceAmount: 9, priceCurrency: "?" }]);
    expect(seenPrice(item("a"))).toMatchObject({ divines: 0.02, listings: 3 });
    expect(seenPrice(item("b"))).toBeUndefined();
  });

  it("traduz o preço em nível", () => {
    expect(priceLevel(0.01)).toBe("low");
    expect(priceLevel(0.1)).toBe("maybe");
    expect(priceLevel(1)).toBe("keep");
  });
});
