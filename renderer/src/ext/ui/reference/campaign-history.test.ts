import { readFileSync } from "node:fs";
import { ok } from "neverthrow";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  campaignLive,
  handleCampaignLogEvent,
  loadCampaignHistory,
  resetCampaignHistoryForTest,
} from "./campaign-live";

const logLines = vi.hoisted(() => ({ current: [] as string[] }));

const LINES = [
  "2026/12/22 20:00:00 100 abcdef01 [INFO Client 1234] : Exilado (Lich) is now level 47",
  '2026/12/22 20:10:00 200 abcdef01 [DEBUG Client 1234] Generating level 45 area "G4_1_1" with seed 1',
  '2026/12/22 20:20:00 300 abcdef01 [DEBUG Client 1234] Generating level 60 area "HideoutFelled" with seed 1',
];
vi.mock("../../adapters/host/build-files-client", () => ({
  fetchCampaignLog: () =>
    Promise.resolve(ok({ ok: true, enabled: true, lines: logLines.current })),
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
  beforeEach(() => {
    resetCampaignHistoryForTest();
    logLines.current = LINES;
  });

  it("app reaberto no meio do jogo já sabe a última área da campanha", async () => {
    loadCampaignHistory();
    await vi.waitFor(() => expect(campaignLive.areaId).toBe("G4_1_1"));
    expect(campaignLive.areaLevel).toBe(45);
    expect(campaignLive.charName).toBe("Exilado");
    expect(campaignLive.zone).toBe("HideoutFelled");
    expect(campaignLive.source).toBe("historical");
    expect(campaignLive.seen).toBe(false);
    expect(campaignLive.lastEventTs).toBeGreaterThan(0);
  });

  it("evento ao vivo promove o estado de histórico para ao vivo", async () => {
    loadCampaignHistory();
    await vi.waitFor(() => expect(campaignLive.source).toBe("historical"));
    handleCampaignLogEvent({
      ts: Date.parse("2026/12/22 20:30:00"),
      ms: 1,
      type: "load-zone",
      zone: "G4_1_2",
      areaLevel: 46,
      seed: 2,
    });
    expect(campaignLive.source).toBe("live");
    expect(campaignLive.seen).toBe(true);
    expect(campaignLive.zone).toBe("G4_1_2");
  });

  it("log vazio mantém origem desconhecida", async () => {
    logLines.current = [];
    loadCampaignHistory();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(campaignLive.source).toBe("unknown");
    expect(campaignLive.areaId).toBe("");
    expect(campaignLive.seen).toBe(false);
  });

  it("ignora subida de nível de outro jogador na cidade", async () => {
    logLines.current = [
      '2026/12/27 23:00:00 100 abcdef01 [DEBUG Client 1234] Generating level 53 area "G4_11_1b" with seed 1',
      "2026/12/27 23:03:27 110 abcdef01 [INFO Client 1234] : Efermuswitch (Lich) chegou ao nível 57",
      '2026/12/28 00:36:30 200 abcdef01 [DEBUG Client 1234] Generating level 55 area "G5_3_1" with seed 1',
      '2026/12/28 00:40:44 300 abcdef01 [DEBUG Client 1234] Generating level 60 area "G5_town" with seed 1',
      "2026/12/28 00:58:17 400 abcdef01 [INFO Client 1234] : Thouki (Artista Marcial) chegou ao nível 63",
    ];
    loadCampaignHistory();
    await vi.waitFor(() => expect(campaignLive.areaId).toBe("G5_town"));
    expect(campaignLive.charName).toBe("Efermuswitch");
    expect(campaignLive.furthest.Efermuswitch).toBe("G5_3_1");
  });

  it("mantém a área mais adiantada ao voltar para o Ato 1", async () => {
    logLines.current = [
      '2026/12/27 23:00:00 100 abcdef01 [DEBUG Client 1234] Generating level 55 area "G5_3_1" with seed 1',
      "2026/12/27 23:03:27 110 abcdef01 [INFO Client 1234] : Efermuswitch (Lich) chegou ao nível 57",
      '2026/12/27 23:10:00 200 abcdef01 [DEBUG Client 1234] Generating level 1 area "G1_town" with seed 1',
    ];
    loadCampaignHistory();
    await vi.waitFor(() => expect(campaignLive.areaId).toBe("G1_town"));
    expect(campaignLive.furthest.Efermuswitch).toBe("G5_3_1");
  });
});
