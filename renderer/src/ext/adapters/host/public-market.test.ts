import { beforeEach, describe, expect, it, vi } from "vitest";
import { Host } from "@/web/background/IPC";
import { loadCastles } from "./public-market";

describe("loadCastles", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("interpreta a resposta real da API de castelos com meta.last_update", async () => {
    const payload = {
      data: [
        {
          index: 0,
          block_x: -2,
          block_y: 12,
          captured: "2026-12-14T12:56:54Z",
          faction: "Ezomyte",
          account: "Dakarien#2335",
          relative_strength: 0.618779,
          commanders: 154,
          adjacent_castle_indices: [34, 43, 68, 77],
          flags: {},
        },
      ],
      meta: { last_update: "2026-12-21T03:08:35Z" },
    };
    const proxySpy = vi.spyOn(Host, "proxy").mockResolvedValue(
      new Response(JSON.stringify(payload), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    const controller = new AbortController();
    const snapshot = await loadCastles(
      "Conquerors of Wraeclast",
      controller.signal,
    );

    expect(proxySpy).toHaveBeenCalledWith(
      "web.poecdn.com/api/endgame-castles/Conquerors%20of%20Wraeclast",
      { signal: controller.signal },
    );
    expect(snapshot.updated).toBe("2026-12-21T03:08:35Z");
    expect(snapshot.data).toHaveLength(1);
    expect(snapshot.data[0]).toMatchObject({
      index: 0,
      faction: "Ezomyte",
      account: "Dakarien#2335",
      adjacent_castle_indices: [34, 43, 68, 77],
    });
  });

  it("aceita meta em array e filtra entradas inválidas", async () => {
    vi.spyOn(Host, "proxy").mockResolvedValue(
      new Response(
        JSON.stringify({
          data: [
            {
              index: 1,
              block_x: 0,
              block_y: 0,
              faction: "Maraketh",
              account: null,
              relative_strength: 1,
              commanders: 2,
              adjacent_castle_indices: [2],
              flags: { UnderAttack: true },
            },
            { index: "bad" },
          ],
          meta: [{ last_update: "2026-12-21T04:00:00Z" }],
        }),
        { status: 200 },
      ),
    );

    const snapshot = await loadCastles(
      "Conquerors of Wraeclast",
      new AbortController().signal,
    );
    expect(snapshot.data).toHaveLength(1);
    expect(snapshot.updated).toBe("2026-12-21T04:00:00Z");
  });

  it("rejeita resposta sem array data", async () => {
    vi.spyOn(Host, "proxy").mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), { status: 200 }),
    );

    await expect(
      loadCastles("Conquerors of Wraeclast", new AbortController().signal),
    ).rejects.toThrow("Invalid castle response");
  });
});
