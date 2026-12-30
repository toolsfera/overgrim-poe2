import {
  sessionTotals,
  type MapSession,
  type SessionCurrency,
} from "./map-session";

const HOUR = 3_600_000;

export interface MapSummary {
  area: string;
  visits: number;
  /** Tempo médio dentro do mapa, em ms. */
  average: number;
  deaths: number;
}

export interface MoneySummary {
  currency: SessionCurrency;
  net: number;
  /** Só o tempo das sessões com algum lançamento conta: as outras não dizem se deu lucro. */
  perHour: number;
}

export interface SessionOverview {
  sessions: number;
  duration: number;
  maps: number;
  completed: number;
  deaths: number;
  /** Tempo médio por mapa, em ms (0 = nenhum mapa ainda). */
  averageMap: number;
  mapsPerHour: number;
  /** Parte do tempo passada dentro dos mapas (0 a 1). */
  inMaps: number;
  money: MoneySummary[];
  /** Do mais feito para o menos. */
  byMap: MapSummary[];
}

/** O que as sessões encerradas dizem juntas. Mapa aberto conta, marcado como concluído ou não. */
export function sessionOverview(
  sessions: readonly MapSession[],
): SessionOverview {
  const totals = sessions.map((session) => sessionTotals(session, 0));
  const sum = (values: number[]) =>
    values.reduce((total, right) => total + right, 0);
  const duration = sum(totals.map((total) => total.duration));
  const timeInMaps = sum(totals.map((total) => total.timeInMaps));
  const visits = sessions.flatMap((session) => session.maps);

  const byMap = new Map<string, { time: number; summary: MapSummary }>();

  for (const { area, duration: time, deaths } of visits) {
    const entry = byMap.get(area) ?? {
      time: 0,
      summary: { area, visits: 0, average: 0, deaths: 0 },
    };
    entry.time += time;
    entry.summary.visits++;
    entry.summary.deaths += deaths;
    entry.summary.average = entry.time / entry.summary.visits;
    byMap.set(area, entry);
  }

  const money = (["divine", "exalted"] as const).flatMap((currency) => {
    const counted = sessions.filter(
      (session) =>
        session.currency === currency && (session.loot > 0 || session.cost > 0),
    );

    if (!counted.length) {
      return [];
    }

    const net = sum(counted.map((session) => session.loot - session.cost));
    const time = sum(counted.map((session) => session.duration));
    return [{ currency, net, perHour: time > 0 ? (net * HOUR) / time : 0 }];
  });

  return {
    sessions: sessions.length,
    duration,
    maps: visits.length,
    completed: sum(totals.map((total) => total.completed)),
    deaths: sum(sessions.map((session) => session.deaths)),
    averageMap: visits.length ? timeInMaps / visits.length : 0,
    mapsPerHour: duration > 0 ? (visits.length * HOUR) / duration : 0,
    inMaps: duration > 0 ? timeInMaps / duration : 0,
    money,
    byMap: [...byMap.values()]
      .map(({ summary }) => summary)
      .sort(
        (left, right) =>
          right.visits - left.visits || right.average - left.average,
      ),
  };
}
