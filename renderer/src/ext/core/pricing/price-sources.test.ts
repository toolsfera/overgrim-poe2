import { describe, expect, it } from "vitest";
import { priceDataSources } from "./price-sources";

describe("priceDataSources", () => {
  it("sem backend, só o proxy do EE2 (comportamento original)", () => {
    expect(priceDataSources("data/item-drop.json", null)).toEqual([
      "api.exiledexchange2.dev/proxy/data/item-drop.json",
    ]);
  });

  it("com backend, ele primeiro e o EE2 como fallback", () => {
    expect(
      priceDataSources("/liga/overviewData.json", "api.example.dev"),
    ).toEqual([
      "api.example.dev/prices/liga/overviewData.json",
      "api.exiledexchange2.dev/proxy/liga/overviewData.json",
    ]);
  });
});
