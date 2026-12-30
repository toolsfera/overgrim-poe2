import type { MapSession, MapVisit } from "../../core/reference/map-session";

export interface SessionHistoryEntry {
  session: MapSession;
  endedAt: number;
}

export interface MapSessionStorage {
  active: MapSession | null;
  history: SessionHistoryEntry[];
}

export const SESSION_HISTORY_LIMIT = 50;

function nonNegative(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function validMap(map: unknown): map is MapVisit {
  if (!map || typeof map !== "object") {
    return false;
  }

  const row = map as Partial<MapVisit>;
  return (
    nonNegative(row.id) &&
    typeof row.area === "string" &&
    (row.instance === null || typeof row.instance === "string") &&
    (row.level === undefined || nonNegative(row.level)) &&
    nonNegative(row.duration) &&
    nonNegative(row.deaths) &&
    (row.outcome === "pending" ||
      row.outcome === "completed" ||
      row.outcome === "failed")
  );
}

function validSession(data: unknown): data is MapSession {
  if (!data || typeof data !== "object") {
    return false;
  }

  const session = data as Partial<MapSession>;
  return (
    nonNegative(session.startedAt) &&
    typeof session.character === "string" &&
    (session.currency === "exalted" || session.currency === "divine") &&
    Array.isArray(session.maps) &&
    session.maps.every(validMap) &&
    nonNegative(session.duration) &&
    nonNegative(session.deaths) &&
    nonNegative(session.loot) &&
    nonNegative(session.cost)
  );
}

function validEntry(data: unknown): data is SessionHistoryEntry {
  if (!data || typeof data !== "object") {
    return false;
  }

  const entry = data as Partial<SessionHistoryEntry>;
  return nonNegative(entry.endedAt) && validSession(entry.session);
}

export function normalizeMapSessions(input: unknown): MapSessionStorage {
  const data =
    input && typeof input === "object"
      ? (input as Partial<MapSessionStorage>)
      : null;
  return {
    active: validSession(data?.active)
      ? { ...data.active, segment: null }
      : null,
    history: Array.isArray(data?.history)
      ? data.history
          .filter(validEntry)
          .slice(0, SESSION_HISTORY_LIMIT)
          .map((entry) => ({
            ...entry,
            session: { ...entry.session, segment: null },
          }))
      : [],
  };
}
