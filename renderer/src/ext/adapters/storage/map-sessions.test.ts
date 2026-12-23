import { describe, expect, it } from "vitest";
import type { MapSession } from "../../core/reference/map-session";
import { normalizeMapSessions, SESSION_HISTORY_LIMIT } from "./map-sessions";

function makeSession(overrides: Partial<MapSession> = {}): MapSession {
  return {
    startedAt: 1000,
    character: "Witch",
    currency: "exalted",
    duration: 5000,
    maps: [
      {
        id: 1,
        instance: "mapwood:123",
        area: "mapwood",
        level: 65,
        duration: 3000,
        deaths: 1,
        outcome: "completed",
      },
    ],
    deaths: 1,
    loot: 12,
    cost: 4,
    segment: { since: 2000, mapId: 1 },
    ...overrides,
  };
}

describe("normalizeMapSessions", () => {
  it("restaura sessão ativa e histórico válidos zerando segment", () => {
    const result = normalizeMapSessions({
      active: makeSession(),
      history: [{ endedAt: 9000, session: makeSession({ startedAt: 500 }) }],
    });

    expect(result.active?.segment).toBeNull();
    expect(result.active?.character).toBe("Witch");
    expect(result.history).toHaveLength(1);
    expect(result.history[0].session.segment).toBeNull();
    expect(result.history[0].endedAt).toBe(9000);
  });

  it("descarta entradas inválidas", () => {
    const result = normalizeMapSessions({
      active: makeSession({ currency: "chaos" as "exalted" }),
      history: [
        { endedAt: -1, session: makeSession() },
        {
          endedAt: 100,
          session: makeSession({
            maps: [
              {
                id: 1,
                instance: null,
                area: "map",
                duration: 10,
                deaths: 0,
                outcome: "invalid" as "pending",
              },
            ],
          }),
        },
        { endedAt: 200, session: makeSession() },
      ],
    });

    expect(result.active).toBeNull();
    expect(result.history).toHaveLength(1);
    expect(result.history[0].endedAt).toBe(200);
  });

  it("respeita o limite de histórico", () => {
    const history = Array.from(
      { length: SESSION_HISTORY_LIMIT + 10 },
      (_, i) => ({
        endedAt: i + 1,
        session: makeSession({ startedAt: i }),
      }),
    );
    const result = normalizeMapSessions({ active: null, history });

    expect(result.history).toHaveLength(SESSION_HISTORY_LIMIT);
    expect(result.history[0].endedAt).toBe(1);
    expect(result.history.at(-1)?.endedAt).toBe(SESSION_HISTORY_LIMIT);
  });

  it("trata entrada nula ou malformada com segurança", () => {
    expect(normalizeMapSessions(null)).toEqual({ active: null, history: [] });
    expect(normalizeMapSessions("invalid")).toEqual({
      active: null,
      history: [],
    });
    expect(normalizeMapSessions({ active: {}, history: "nope" })).toEqual({
      active: null,
      history: [],
    });
  });
});
