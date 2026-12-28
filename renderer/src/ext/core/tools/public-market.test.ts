import { describe, expect, it } from "vitest";
import {
  buildTrendChart,
  exchangeQuote,
  pairTrend,
  trendPoints,
  type ExchangeHour,
} from "./public-market";

const sampleHour: ExchangeHour = {
  hour: 1_700_000_000,
  markets: [
    {
      league: "Standard",
      market_pair: ["currency/Exalted", "currency/Divine"],
      volume_traded: {
        "currency/Exalted": 100,
        "currency/Divine": 2,
      },
    },
    {
      league: "Hardcore",
      market_pair: ["currency/Exalted", "currency/Divine"],
      volume_traded: {
        "currency/Exalted": 80,
        "currency/Divine": 4,
      },
    },
  ],
};

describe("exchangeQuote", () => {
  it("calcula taxa independente da ordem do par", () => {
    expect(
      exchangeQuote(
        sampleHour,
        "Standard",
        "currency/Exalted",
        "currency/Divine",
      ),
    ).toEqual({
      hour: 1_700_000_000,
      rate: 0.02,
      fromVolume: 100,
      toVolume: 2,
    });

    expect(
      exchangeQuote(
        sampleHour,
        "Standard",
        "currency/Divine",
        "currency/Exalted",
      ),
    ).toEqual({
      hour: 1_700_000_000,
      rate: 50,
      fromVolume: 2,
      toVolume: 100,
    });
  });

  it("filtra pela liga informada", () => {
    expect(
      exchangeQuote(
        sampleHour,
        "Hardcore",
        "currency/Divine",
        "currency/Exalted",
      )?.rate,
    ).toBe(20);
    expect(
      exchangeQuote(
        sampleHour,
        "Unknown",
        "currency/Divine",
        "currency/Exalted",
      ),
    ).toBeNull();
  });

  it("retorna null para par ausente ou volumes inválidos", () => {
    const badHour: ExchangeHour = {
      hour: 1_700_000_000,
      markets: [
        {
          league: "Standard",
          market_pair: ["a", "b"],
          volume_traded: { a: 0, b: 10 },
        },
        {
          league: "Standard",
          market_pair: ["c", "d"],
          volume_traded: { c: -5, d: 10 },
        },
        {
          league: "Standard",
          market_pair: ["e", "f"],
          volume_traded: { e: Number.NaN, f: 10 },
        },
        {
          league: "Standard",
          market_pair: ["g", "h"],
          volume_traded: { g: Number.POSITIVE_INFINITY, h: 10 },
        },
      ],
    };

    expect(exchangeQuote(sampleHour, "Standard", "x", "y")).toBeNull();
    expect(exchangeQuote(badHour, "Standard", "a", "b")).toBeNull();
    expect(exchangeQuote(badHour, "Standard", "c", "d")).toBeNull();
    expect(exchangeQuote(badHour, "Standard", "e", "f")).toBeNull();
    expect(exchangeQuote(badHour, "Standard", "g", "h")).toBeNull();
  });
});

describe("pairTrend", () => {
  const hour = (at: number, exalted: number): ExchangeHour => ({
    hour: at,
    markets: [
      {
        league: "Standard",
        market_pair: ["exalted", "divine"],
        volume_traded: { exalted, divine: 1 },
      },
    ],
  });
  const hours = [hour(3, 300), hour(2, 0), hour(1, 200)];

  it("dá a taxa mais nova e a variação, pulando horas sem negociação", () => {
    const trend = pairTrend(hours, "Standard", "divine", "exalted")!;
    expect(trend.latest.rate).toBe(300);
    expect(trend.quotes).toHaveLength(2);
    expect(trend.change).toBeCloseTo(0.5);
    expect(trendPoints(trend, 100, 40)).toBe("0.00,36.00 100.00,4.00");
  });

  it("uma hora só não tem variação nem traço; par igual ou ausente não existe", () => {
    const trend = pairTrend([hours[0]], "Standard", "divine", "exalted")!;
    expect(trend.change).toBeNull();
    expect(trendPoints(trend, 100, 40)).toBe("");
    expect(pairTrend(hours, "Standard", "divine", "divine")).toBeNull();
    expect(pairTrend(hours, "Hardcore", "divine", "exalted")).toBeNull();
  });
});

describe("buildTrendChart", () => {
  const hour = (at: number, exalted: number): ExchangeHour => ({
    hour: at,
    markets: [
      {
        league: "Standard",
        market_pair: ["exalted", "divine"],
        volume_traded: { exalted, divine: 1 },
      },
    ],
  });

  it("quebra o segmento e conta lacunas quando falta hora no intervalo", () => {
    const t0 = 1_700_000_000;
    const trend = pairTrend(
      [hour(t0 + 10_800, 300), hour(t0 + 3_600, 200), hour(t0, 100)],
      "Standard",
      "divine",
      "exalted",
    )!;
    const chart = buildTrendChart(trend, { width: 400, height: 200 });
    expect(chart.gaps).toBe(1);
    expect(chart.segments).toHaveLength(2);
    expect(chart.segments[0]).toHaveLength(2);
    expect(chart.segments[1]).toHaveLength(1);
    expect(chart.singlePoint).toBe(false);
    // Posição X usa tempo real: t0+3600 fica a 1/3 da largura, não na metade.
    const [p0, p1, p2] = chart.points;
    const ratio = (p1.x - p0.x) / (p2.x - p0.x);
    expect(ratio).toBeCloseTo(1 / 3, 2);
  });

  it("trata ponto único e taxa constante sem NaN", () => {
    const one = pairTrend(
      [hour(1_700_000_000, 100)],
      "Standard",
      "divine",
      "exalted",
    )!;
    const oneChart = buildTrendChart(one, { width: 400, height: 200 });
    expect(oneChart.singlePoint).toBe(true);
    expect(oneChart.yTicks).toHaveLength(1);
    expect(Number.isFinite(oneChart.points[0].x)).toBe(true);

    const flat = pairTrend(
      [hour(1_700_003_600, 150), hour(1_700_000_000, 150)],
      "Standard",
      "divine",
      "exalted",
    )!;
    const flatChart = buildTrendChart(flat, { width: 400, height: 200 });
    expect(flatChart.yTicks).toHaveLength(1);
    expect(flatChart.points[0].y).toBe(flatChart.points[1].y);
    expect(Number.isFinite(flatChart.points[0].y)).toBe(true);
  });
});
