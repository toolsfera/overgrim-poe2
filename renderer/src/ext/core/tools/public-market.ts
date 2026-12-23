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
