import { ok } from "neverthrow";
import { expect, it, vi } from "vitest";
import type { ClientLogEvent } from "@ipc/types";

import {
  mapSessions,
  startMapSession,
  trackSessionLog,
} from "./map-session-store";

vi.mock("../../adapters/host/build-files-client", () => ({
  fetchCurrentCharacter: vi.fn(async () =>
    ok({
      ok: true,
      enabled: true,
      character: { name: "Eu", className: "Witch", level: 92 },
    }),
  ),
}));

it("conta a morte do personagem sem precisar subir de nível antes", async () => {
  startMapSession("divine");
  await vi.waitFor(() =>
    expect(mapSessions.value.active?.character).toBe("Eu"),
  );
  const value = Date.now() + 1000;
  const death = (charName: string, ms: number): ClientLogEvent => ({
    type: "player-death",
    charName,
    ts: value + ms,
    ms,
  });
  trackSessionLog(death("Outro", 1));
  trackSessionLog(death("Eu", 2));
  expect(mapSessions.value.active?.deaths).toBe(1);
});
