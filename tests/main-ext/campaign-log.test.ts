import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { readCampaignLog } from "../../main/src/ext/build-files/campaign-log";

const HEAD = "2026/12/22 09:51:45 1 2caa05ff";
const KEPT = [
  `${HEAD} [DEBUG Client 1] Generating level 41 area "G3_9" with seed 2`,
  `${HEAD} [INFO Client 1] Mektul, o Mestre da Forja: <<set:F>>Perfeição...`,
  `${HEAD} [INFO Client 1] : Eu (Witch) chegou ao nível 43`,
];
const DROPPED = [
  `${HEAD} [INFO Client 1] #Fulano: oi`,
  `${HEAD} [INFO Client 1] $Fulano: vendo`,
  `${HEAD} [INFO Client 1] @From Fulano: oi`,
  `${HEAD} [INFO Client 1] Tile hash: 1`,
  `${HEAD} [INFO Client 1] [WINDOW] Lost focus`,
];

describe("o que o log conta da campanha", () => {
  it("devolve áreas, falas e mensagens do sistema, sem o chat", async () => {
    const dir = await mkdtemp(join(tmpdir(), "ext-log-"));

    try {
      const clientLog = join(dir, "Client.txt");
      await writeFile(clientLog, [...KEPT, ...DROPPED].join("\r\n"));
      expect(await readCampaignLog({ readClientLog: true, clientLog })).toEqual(
        { ok: true, enabled: true, lines: KEPT },
      );
    } finally {
      await rm(dir, { recursive: true });
    }
  });

  it("não abre o arquivo com a leitura do log desligada", async () => {
    expect(
      await readCampaignLog({ readClientLog: false, clientLog: "x" }),
    ).toEqual({ ok: true, enabled: false });
  });
});
