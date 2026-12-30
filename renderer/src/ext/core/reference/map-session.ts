import type { ClientLogEvent, LoadZoneEvent } from "@ipc/types";

export type MapOutcome = "pending" | "completed" | "failed";
export type SessionCurrency = "exalted" | "divine";

export interface MapVisit {
  id: number;
  instance: string | null;
  area: string;
  level?: number;
  duration: number;
  deaths: number;
  outcome: MapOutcome;
}

export interface MapSession {
  startedAt: number;
  character: string;
  currency: SessionCurrency;
  duration: number;
  maps: readonly MapVisit[];
  deaths: number;
  loot: number;
  cost: number;
  segment: { since: number; mapId: number | null } | null;
}

export function newMapSession(
  startedAt: number,
  currency: SessionCurrency,
  character: string,
): MapSession {
  return {
    startedAt,
    character,
    currency,
    duration: 0,
    maps: [],
    deaths: 0,
    loot: 0,
    cost: 0,
    segment: { since: startedAt, mapId: null },
  };
}

/** Acumula o segmento quando muda de área, pausa ou encerra a sessão. */
export function settleSession(session: MapSession, time: number): MapSession {
  const segment = session.segment;

  if (!segment) {
    return session;
  }

  const delta = Math.max(0, time - segment.since);
  return {
    ...session,
    duration: session.duration + delta,
    maps: session.maps.map((map) =>
      map.id === segment.mapId
        ? { ...map, duration: map.duration + delta }
        : map,
    ),
    segment: null,
  };
}

export function resumeSession(session: MapSession, time: number): MapSession {
  return session.segment
    ? session
    : { ...session, segment: { since: time, mapId: null } };
}

/** Os mapas do Atlas usam IDs Map... no log. Áreas desconhecidas admitem início manual. */
export function isAtlasZone(zone: string): boolean {
  return /^map[a-z0-9_]+$/i.test(zone);
}

function enterMap(
  session: MapSession,
  time: number,
  area: string,
  instance: string | null,
  level?: number,
): MapSession {
  if (!session.segment) {
    return session;
  }

  const current = session.maps.find((map) => map.id === session.segment?.mapId);
  // Sem seed, só repetimos a área enquanto o jogador ainda está nela.
  const known = instance
    ? session.maps.find((map) => map.instance === instance)
    : current?.instance === null && current.area === area
      ? current
      : undefined;

  if (known && known.id === current?.id) {
    return session;
  }

  const settled = settleSession(session, time);
  const entry: MapVisit = known ?? {
    id: session.maps.length + 1,
    instance,
    area,
    level,
    duration: 0,
    deaths: 0,
    outcome: "pending",
  };
  return {
    ...settled,
    maps: known ? settled.maps : [...settled.maps, entry],
    segment: { since: time, mapId: entry.id },
  };
}

function enterZone(
  session: MapSession,
  event: LoadZoneEvent,
  time: number,
): MapSession {
  const zone = event.zone.toLowerCase();

  if (isAtlasZone(zone)) {
    const instance =
      Number.isInteger(event.seed) && event.seed > 1
        ? `${zone}:${event.seed}`
        : null;
    return enterMap(session, time, zone, instance, event.areaLevel);
  }

  if (session.segment?.mapId == null) {
    return session;
  }

  return resumeSession(settleSession(session, time), time);
}

function logDeath(session: MapSession): MapSession {
  return {
    ...session,
    deaths: session.deaths + 1,
    maps: session.maps.map((map) =>
      map.id === session.segment?.mapId
        ? { ...map, deaths: map.deaths + 1 }
        : map,
    ),
  };
}

export function trackMapEvent(
  session: MapSession,
  event: ClientLogEvent,
): MapSession {
  if (
    !session.segment ||
    !Number.isFinite(event.ts) ||
    event.ts + 999 < session.segment.since
  ) {
    return session;
  }

  const time = Math.max(session.segment.since, event.ts);

  if (event.type === "load-zone") {
    return enterZone(session, event, time);
  }

  if (event.type === "game-start" || event.type === "login") {
    return resumeSession(settleSession(session, time), time);
  }

  if (event.type === "level-up") {
    return session.character === event.charName
      ? session
      : { ...session, character: event.charName };
  }

  if (event.type === "player-death" && session.character === event.charName) {
    return logDeath(session);
  }

  return session;
}

export function enterManualMap(
  session: MapSession,
  time: number,
  area: string,
): MapSession {
  return session.segment
    ? enterMap(
        resumeSession(settleSession(session, time), time),
        time,
        area,
        null,
      )
    : session;
}

export function setMapOutcome(
  session: MapSession,
  id: number,
  outcome: MapOutcome,
  time: number,
): MapSession {
  const current =
    id === session.segment?.mapId && outcome !== "pending"
      ? resumeSession(settleSession(session, time), time)
      : session;
  return {
    ...current,
    maps: current.maps.map((map) =>
      map.id === id ? { ...map, outcome } : map,
    ),
  };
}

export function sessionTotals(session: MapSession, now: number) {
  const elapsed = session.segment
    ? Math.max(0, now - session.segment.since)
    : 0;
  const timeInMaps =
    session.maps.reduce((sum, map) => sum + map.duration, 0) +
    (session.segment?.mapId != null ? elapsed : 0);
  const duration = session.duration + elapsed;
  const completed = session.maps.filter(
    (map) => map.outcome === "completed",
  ).length;
  return {
    duration,
    timeInMaps,
    timeOutside: duration - timeInMaps,
    completed,
    mapsPerHour: duration > 0 ? (completed * 3_600_000) / duration : 0,
    net: session.loot - session.cost,
  };
}
