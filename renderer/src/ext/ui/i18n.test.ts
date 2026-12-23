import { formatNumber } from "./i18n";

describe("formatNumber", () => {
  it("usa vírgula decimal em português e ponto em inglês", () => {
    expect(formatNumber(148.1, "pt")).toBe("148,1");
    expect(formatNumber(148.1, "en")).toBe("148.1");
  });

  it("limita a uma casa decimal", () => {
    expect(formatNumber(5.25, "en")).toBe("5.3");
  });
});
