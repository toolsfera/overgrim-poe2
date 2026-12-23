import { describe, expect, it } from "vitest";
import type { LoadZoneEvent } from "@ipc/types";
import {
  enterManualMap,
  newMapSession,
  resumeSession,
  sessionTotals,
  setMapOutcome,
  settleSession,
  trackMapEvent,
} from "./map-session";

const zone = (area: string, seed: number, time: number): LoadZoneEvent => ({
  type: "load-zone",
  zone: area,
  seed,
  ms: time,
  ts: time,
  areaLevel: 65,
});

describe("map session", () => {
  it("counts re-entry to the same seeded map only once and times the hideout separately", () => {
    const start = newMapSession(1000, "divine", "Witch");
    const first = trackMapEvent(start, zone("MapSpiderWoods", 100, 2000));
    const hideout = trackMapEvent(first, zone("HideoutSummit", 1, 5000));
    const reentry = trackMapEvent(hideout, zone("MapSpiderWoods", 100, 7000));
    const nextMap = trackMapEvent(reentry, zone("MapSpiderWoods", 200, 8000));
    expect(nextMap.maps.map((map) => [map.instance, map.duration])).toEqual([
      ["mapspiderwoods:100", 4000],
      ["mapspiderwoods:200", 0],
    ]);
    expect(sessionTotals(nextMap, 10_000)).toMatchObject({
      timeOutside: 3000,
      timeInMaps: 6000,
    });
  });

  it("does not infer completion from leaving a zone and tracks deaths for the session character", () => {
    const start = newMapSession(1000, "exalted", "Witch");
    const entered = trackMapEvent(start, zone("MapSpiderWoods", 100, 2000));
    const death = {
      type: "player-death",
      charName: "Other",
      ts: 3000,
      ms: 3000,
    } as const;
    expect(trackMapEvent(entered, death)).toBe(entered);
    const died = trackMapEvent(entered, { ...death, charName: "Witch" });
    const hideout = trackMapEvent(died, zone("HideoutSummit", 1, 4000));
    expect(hideout.maps[0]).toMatchObject({ deaths: 1, outcome: "pending" });
    const completed = setMapOutcome(hideout, 1, "completed", 4000);
    expect(sessionTotals(completed, 5000).completed).toBe(1);
  });

  it("starts separate manual maps with the same label and excludes paused time", () => {
    const start = newMapSession(1000, "divine", "");
    const first = enterManualMap(start, 1000, "Map without ID");
    const second = enterManualMap(first, 2000, "Map without ID");
    const paused = settleSession(second, 3000);
    const resumed = resumeSession(paused, 30_000);
    expect(second.maps).toHaveLength(2);
    expect(sessionTotals(resumed, 31_000)).toMatchObject({
      duration: 3000,
      timeInMaps: 2000,
      timeOutside: 1000,
    });
  });
});
