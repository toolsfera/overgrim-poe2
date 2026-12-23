import { readFileSync } from "node:fs";
import { ok } from "neverthrow";
import { describe, expect, it, vi } from "vitest";
import { campaignLive, loadCampaignHistory } from "./campaign-live";

const LINES = [
  "2026/12/22 20:00:00 100 abcdef01 [INFO Client 1234] : Exilado (Lich) is now level 47",
  '2026/12/22 20:10:00 200 abcdef01 [DEBUG Client 1234] Generating level 45 area "G4_1_1" with seed 1',
  '2026/12/22 20:20:00 300 abcdef01 [DEBUG Client 1234] Generating level 60 area "HideoutFelled" with seed 1',
];
vi.mock("../../adapters/host/build-files-client", () => ({
  fetchCampaignLog: () =>
    Promise.resolve(ok({ ok: true, enabled: true, lines: LINES })),
}));

/** O leitor do EE2 precisa do idioma carregado; aqui basta reconhecer a troca de área. */
vi.mock("@/web/client-log/client-log-parser", () => ({
  parseClientLogText: (text: string, date: string, ms: number) => {
    const base = { ts: Date.parse(date), ms };
    const [, level, zone] = /level (\d+) area "(.+?)"/.exec(text) ?? [];
    return zone
      ? { ...base, type: "load-zone", zone, areaLevel: Number(level), seed: 1 }
      : { ...base, type: "log" };
  },
}));
/** Os dados do app, lidos do disco no lugar do servidor. */
vi.stubGlobal("fetch", (url: string) => {
  const file = url.split("ext-data/")[1];
  return file
    ? Promise.resolve(
        new Response(readFileSync(`public/ext-data/${file}`, "utf8")),
      )
    : Promise.reject(new Error(url));
});

describe("histórico da campanha", () => {
  it("app reaberto no meio do jogo já sabe a última área da campanha", async () => {
    loadCampaignHistory();
    await vi.waitFor(() => expect(campaignLive.areaId).toBe("G4_1_1"));
    expect(campaignLive.areaLevel).toBe(45);
    expect(campaignLive.charName).toBe("Exilado");
    expect(campaignLive.zone).toBe("HideoutFelled");
  });
});
