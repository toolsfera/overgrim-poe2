import { Host } from "@/web/background/IPC";
import type {
  Castle,
  CastleSnapshot,
  ExchangeHour,
  ExchangeMarket,
} from "../../core/tools/public-market";

const HOST = "web.poecdn.com/api";
const exchangeCache = new Map<number, Promise<ExchangeHour>>();

async function getJson(path: string, signal?: AbortSignal): Promise<unknown> {
  const response = await Host.proxy(`${HOST}/${path}`, { signal });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  return response.json();
}

export function loadExchangeHour(hour: number): Promise<ExchangeHour> {
  const cached = exchangeCache.get(hour);

  if (cached) {
    return cached;
  }

  const request = getJson(`currency-exchange/poe2/${hour}`)
    .then((body) => {
      const markets = (body as { markets?: unknown })?.markets;

      if (!Array.isArray(markets)) {
        throw new Error("Invalid market response");
      }

      const entries = (markets as ExchangeMarket[]).filter(
        (entry) =>
          entry &&
          typeof entry.league === "string" &&
          Array.isArray(entry.market_pair) &&
          entry.market_pair.length === 2 &&
          entry.market_pair.every((id) => typeof id === "string") &&
          entry.volume_traded &&
          typeof entry.volume_traded === "object",
      );

      if (!entries.length) {
        exchangeCache.delete(hour);
      }

      return { hour, markets: entries };
    })
    .catch((error: unknown) => {
      exchangeCache.delete(hour);
      throw error;
    });
  exchangeCache.set(hour, request);

  if (exchangeCache.size > 24) {
    exchangeCache.delete(exchangeCache.keys().next().value!);
  }

  return request;
}

export async function loadCastles(
  league: string,
  signal: AbortSignal,
): Promise<CastleSnapshot> {
  const body = (await getJson(
    `endgame-castles/${encodeURIComponent(league)}`,
    signal,
  )) as {
    data?: unknown;
    meta?: { last_update?: string } | Array<{ last_update?: string }>;
  } | null;

  if (!Array.isArray(body?.data)) {
    throw new Error("Invalid castle response");
  }

  return {
    data: (body.data as Castle[]).filter(
      (entry) =>
        entry &&
        Number.isFinite(entry.index) &&
        Number.isFinite(entry.relative_strength) &&
        typeof entry.faction === "string" &&
        Array.isArray(entry.adjacent_castle_indices),
    ),
    updated:
      (Array.isArray(body.meta)
        ? body.meta[0]?.last_update
        : body.meta?.last_update) ?? null,
  };
}
