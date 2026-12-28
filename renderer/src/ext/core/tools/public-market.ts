export interface ExchangeMarket {
  league: string;
  market_pair: [string, string];
  volume_traded: Record<string, number>;
}

export interface ExchangeHour {
  hour: number;
  markets: ExchangeMarket[];
}

export interface Castle {
  index: number;
  block_x: number;
  block_y: number;
  faction: string;
  account: string | null;
  /** Quando o dono atual tomou o castelo (ISO). */
  captured?: string;
  relative_strength: number;
  commanders: number;
  adjacent_castle_indices: number[];
  flags: { BloodMoon?: boolean; UnderAttack?: boolean };
}

export interface CastleSnapshot {
  data: Castle[];
  updated: string | null;
}

export function exchangeQuote(
  hour: ExchangeHour,
  league: string,
  from: string,
  to: string,
) {
  const market = hour.markets.find(
    (entry) =>
      entry.league === league &&
      entry.market_pair.includes(from) &&
      entry.market_pair.includes(to),
  );
  const fromVolume = market?.volume_traded[from];
  const toVolume = market?.volume_traded[to];
  if (
    !fromVolume ||
    !toVolume ||
    !Number.isFinite(fromVolume) ||
    !Number.isFinite(toVolume) ||
    fromVolume < 0 ||
    toVolume < 0
  )
    return null;
  return { hour: hour.hour, rate: toVolume / fromVolume, fromVolume, toVolume };
}

export type ExchangeQuote = NonNullable<ReturnType<typeof exchangeQuote>>;

export interface PairTrend {
  /** Da hora mais nova para a mais antiga; só as que têm negociação. */
  quotes: ExchangeQuote[];
  latest: ExchangeQuote;
  /** Quanto a taxa mudou da hora mais antiga até agora; `null` com uma hora só. */
  change: number | null;
}

/** A taxa de um par agora e nas últimas horas; `null` sem negociação nenhuma. */
export function pairTrend(
  hours: readonly ExchangeHour[],
  league: string,
  from: string,
  to: string,
): PairTrend | null {
  if (from === to) return null;
  const quotes = hours.flatMap(
    (hour) => exchangeQuote(hour, league, from, to) ?? [],
  );
  if (!quotes.length) return null;
  const oldest = quotes[quotes.length - 1].rate;
  return {
    quotes,
    latest: quotes[0],
    change: quotes.length > 1 ? quotes[0].rate / oldest - 1 : null,
  };
}

export interface ChartPoint {
  x: number;
  y: number;
  hour: number;
  rate: number;
  fromVolume: number;
  toVolume: number;
}

export interface TrendChart {
  segments: ChartPoint[][];
  points: ChartPoint[];
  yTicks: Array<{ y: number; value: number }>;
  xTicks: Array<{ x: number; hour: number }>;
  gaps: number;
  singlePoint: boolean;
}

const HOUR_SECONDS = 3600;

/**
 * Pontos e eixos honestos para o gráfico principal: posiciona X pelo horário real
 * (segundos Unix) e quebra a linha quando falta uma ou mais horas entre observações.
 */
export function buildTrendChart(
  { quotes }: PairTrend,
  opts: {
    width: number;
    height: number;
    padLeft?: number;
    padRight?: number;
    padTop?: number;
    padBottom?: number;
  },
): TrendChart {
  const padLeft = opts.padLeft ?? 56;
  const padRight = opts.padRight ?? 16;
  const padTop = opts.padTop ?? 14;
  const padBottom = opts.padBottom ?? 28;
  const plotW = Math.max(1, opts.width - padLeft - padRight);
  const plotH = Math.max(1, opts.height - padTop - padBottom);
  const ordered = [...quotes].sort((a, b) => a.hour - b.hour);

  if (!ordered.length) {
    return {
      segments: [],
      points: [],
      yTicks: [],
      xTicks: [],
      gaps: 0,
      singlePoint: false,
    };
  }

  const rates = ordered.map((q) => q.rate);
  const minRate = Math.min(...rates);
  const maxRate = Math.max(...rates);
  const spanRate = maxRate - minRate;
  const yOf = (rate: number) =>
    spanRate
      ? padTop + plotH - ((rate - minRate) / spanRate) * plotH
      : padTop + plotH / 2;

  const minHour = ordered[0].hour;
  const maxHour = ordered[ordered.length - 1].hour;
  const spanHour = maxHour - minHour;
  const xOf = (hour: number) =>
    spanHour
      ? padLeft + ((hour - minHour) / spanHour) * plotW
      : padLeft + plotW / 2;

  const points: ChartPoint[] = ordered.map((q) => ({
    x: xOf(q.hour),
    y: yOf(q.rate),
    hour: q.hour,
    rate: q.rate,
    fromVolume: q.fromVolume,
    toVolume: q.toVolume,
  }));

  const segments: ChartPoint[][] = [];
  let gaps = 0;
  for (let i = 0; i < points.length; i++) {
    if (i === 0) {
      segments.push([points[i]]);
      continue;
    }
    const delta = points[i].hour - points[i - 1].hour;
    if (delta > HOUR_SECONDS * 1.1) {
      gaps += Math.max(1, Math.round(delta / HOUR_SECONDS) - 1);
      segments.push([points[i]]);
    } else {
      segments[segments.length - 1].push(points[i]);
    }
  }

  const yTicks = spanRate
    ? [
        { y: padTop, value: maxRate },
        { y: padTop + plotH / 2, value: (minRate + maxRate) / 2 },
        { y: padTop + plotH, value: minRate },
      ]
    : [{ y: padTop + plotH / 2, value: minRate }];

  const xTicks: Array<{ x: number; hour: number }> =
    spanHour > 0
      ? [
          { x: padLeft, hour: minHour },
          ...(ordered.length > 2
            ? [{ x: padLeft + plotW / 2, hour: (minHour + maxHour) / 2 }]
            : []),
          { x: padLeft + plotW, hour: maxHour },
        ]
      : [{ x: padLeft + plotW / 2, hour: minHour }];

  return {
    segments,
    points,
    yTicks,
    xTicks,
    gaps,
    singlePoint: ordered.length === 1,
  };
}

/** Pontos do traço num quadro de `width` × `height`; vazio com menos de duas horas. */
export function trendPoints(
  { quotes }: PairTrend,
  width: number,
  height: number,
): string {
  const rates = quotes.map((quote) => quote.rate).reverse();
  if (rates.length < 2) return "";
  const min = Math.min(...rates);
  const span = Math.max(...rates) - min;
  const margin = height / 10;
  return rates
    .map((rate, i) => {
      const x = (i / (rates.length - 1)) * width;
      const y = span
        ? height - margin - ((rate - min) / span) * (height - 2 * margin)
        : height / 2;
      return `${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(" ");
}
