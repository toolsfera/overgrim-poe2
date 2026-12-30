import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ userData: "" }));

vi.mock("electron", () => ({
  app: {
    getPath: () => state.userData,
  },
}));

import { FileWriter } from "../../main/src/host-files/FileWriter";

describe("FileWriter client-log", () => {
  it("cria a pasta csv-data e grava eventos concorrentes sem erro", async () => {
    const dir = await mkdtemp(join(tmpdir(), "ext-fw-"));
    state.userData = dir;

    try {
      const handlers = new Map<string, Array<(e: unknown) => unknown>>();
      const server = {
        onEventAnyClient: (name: string, handler: (e: unknown) => unknown) => {
          const list = handlers.get(name) ?? [];
          list.push(handler);
          handlers.set(name, list);
        },
      };
      const logs: string[] = [];
      const logger = { write: (msg: string) => logs.push(msg) };

      const writer = new FileWriter(server as never, logger as never);
      await writer.restart(true, null);

      const writeHandlers = handlers.get("CLIENT->MAIN::write-data") ?? [];
      expect(writeHandlers).toHaveLength(1);

      const first = writeHandlers[0]({
        action: "client-log-event",
        data: { ts: 100, type: "load-zone", zone: "G1_1" },
        close: false,
      });
      const second = writeHandlers[0]({
        action: "client-log-event",
        data: { ts: 200, type: "load-zone", zone: "G1_2" },
        close: true,
      });
      await Promise.all([first, second]);

      const contents = await readFile(
        join(dir, "apt-data", "csv-data", "client-log.ndjson"),
        "utf8",
      );
      const lines = contents
        .trim()
        .split("\n")
        .map((line) => JSON.parse(line));
      expect(lines).toEqual([
        { ts: 100, type: "load-zone", zone: "G1_1" },
        { ts: 200, type: "load-zone", zone: "G1_2" },
      ]);
      expect(logs.filter((msg) => msg.startsWith("error "))).toEqual([]);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});
