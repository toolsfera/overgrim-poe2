import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanLog,
  fitLog,
  isContactOk,
  readFeedbackDraft,
  tail,
  type FeedbackDraft,
} from "../../ipc/ext/feedback";
import { LogFiles } from "../../main/src/ext/feedback/log-files";
import { Feedback } from "../../main/src/ext/feedback/feedback";

const REPORT_ID = "0b9f2d3e-1111-4222-8333-444455556666";
const SCREEN = { character: "", appLanguage: "pt" };
const DRAFT: FeedbackDraft = {
  id: REPORT_ID,
  kind: "bug",
  message: "O preço não abre mais.",
  area: "ext-gems",
  contact: "",
  canPublish: false,
  itemText: "",
  log: "",
};

describe("limpar o log", () => {
  it("tira usuário do Windows, e-mail, sessão e nomes, e deixa o resto", () => {
    const clean = cleanLog(
      [
        String.raw`[10:00:00] error em C:\Users\Maria Souza\Documents\a.xml`,
        "[10:00:01] error em C:/Users/maria/AppData/x",
        "[10:00:02] contato maria.s@exemplo.com.br",
        "[10:00:03] Cookie: POESESSID=0123456789abcdef0123456789abcdef; a",
        '[10:00:04] {"access_token":"abc.def-ghi","n":1}',
        "[10:00:05] Authorization: Bearer eyJhbGciOi.x.y",
        "[10:00:06] Lança-Cega (Bruxa) entrou; conta Fulano#1234",
        "[10:00:07] error [proxy] net::ERR_TIMED_OUT (poe.ninja)",
      ].join("\n"),
      ["maria", "Lança-Cega", "Fulano#1234", "Fulano", ""],
    );

    for (const leak of [
      "Souza",
      "maria",
      "exemplo.com",
      "0123456789abcdef",
      "abc.def",
      "eyJ",
      "Lança-Cega",
      "Fulano",
      "1234",
    ]) {
      expect(clean).not.toContain(leak);
    }

    expect(clean).toContain(String.raw`C:\Users\***\Documents\a.xml`);
    expect(clean).toContain("ERR_TIMED_OUT (poe.ninja)");
    expect(cleanLog(clean, ["maria"])).toBe(clean);
  });

  it("tira as teclas, que são de qualquer programa", () => {
    const keys =
      "[10:00:00] debug [Shortcuts] Keydown Ctrl + S\n[10:00:00] debug [Shortcuts] Keyup S\nfica";
    expect(cleanLog(keys)).toBe("fica");
  });

  it("nome curto não apaga pedaço de palavra", () => {
    expect(cleanLog("Ana analisou", ["Ana"])).toBe("*** analisou");
    expect(cleanLog("erro no ar", ["ar"])).toBe("erro no ar");
  });

  it("corta pelo começo, numa linha inteira", () => {
    expect(tail("um\ndois\ntres", 7)).toBe("tres");
  });

  it("cabe no limite do site, contando acento e barra em bytes", () => {
    const size = (text: string) => Buffer.byteLength(text);

    for (const line of ["ação é ó\n", String.raw`C:\\a\\b` + "\n", "x\n"]) {
      const log = fitLog(line.repeat(120_000));
      expect(size(log)).toBeLessThanOrEqual(204_800);
      expect(log.startsWith(line.trimEnd())).toBe(true);
      const draft = readFeedbackDraft({
        ...DRAFT,
        message: "é".repeat(9000),
        itemText: "ã".repeat(9000),
        log,
      });
      expect(size(draft!.itemText)).toBeLessThanOrEqual(5120);
      expect(size(JSON.stringify(draft))).toBeLessThan(300_000);
    }
  });

  it("aceita e-mail vazio e recusa o torto", () => {
    expect(["", " ", "a@b.com"].every(isContactOk)).toBe(true);
    expect(["a", "a@b", "a b@c.com"].some(isContactOk)).toBe(false);
  });
});

describe("log em arquivo", () => {
  let dir: string;
  let day = new Date(2026, 11, 23, 23, 59);
  const files = (max?: number) => new LogFiles(dir, () => day, max);
  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "overgrim-log-"));
    day = new Date(2026, 11, 23, 23, 59);
  });
  afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

  it("abre um arquivo por dia e guarda três", () => {
    const log = files();

    for (let i = 0; i < 5; i++) {
      day = new Date(2026, 11, 28 + i);
      log.append(`dia ${i}\n`);
    }

    expect(fs.readdirSync(dir)).toEqual([
      "2026-12-30.log",
      "2026-12-31.log",
      "2027-01-01.log",
    ]);
    expect(log.today()).toBe("dia 4\n");
  });

  it("continua o arquivo do dia depois de reabrir o app", () => {
    files().append("um\n");
    files().append("dois\n");
    expect(files().today()).toBe("um\ndois\n");
  });

  it("não passa do limite: joga fora o começo", () => {
    const log = files(1000);

    for (let i = 0; i < 200; i++) {
      log.append(`linha ${i} com texto\n`);
    }

    expect(log.today().length).toBeLessThan(1100);
    expect(log.today()).toMatch(/^linha \d+ com texto\n/);
    expect(log.today()).toMatch(/linha 199 com texto\n$/);
  });

  it("nunca grava tecla", () => {
    const log = files();
    log.append("[10:00:00] debug [Shortcuts] Keydown A\n");
    expect(log.today()).toBe("");
  });
});

describe("enviar", () => {
  const config = JSON.stringify({
    language: "pt",
    leagueId: "Standard",
    accountName: "Fulano#1234",
  });
  const make = (
    respond: () => Response | Promise<Response>,
    url = "https://s",
  ) => {
    const fetch = vi.fn(async () => await respond());
    const writeLog = vi.fn();
    const feedback = new Feedback({
      url: url || null,
      fetch: fetch as never,
      logToday: () => "[10:00] conta Fulano#1234 jogando com Zé Lança\n",
      writeLog,
      version: "0.1.0",
      portable: false,
      gameData: () => "1.0.0c",
    });
    return { feedback, fetch, writeLog };
  };
  const json = (status: number, body: unknown, headers = {}) =>
    new Response(JSON.stringify(body), { status, headers });

  it("mostra antes o que vai, já limpo", () => {
    const { feedback } = make(() => json(201, {}));
    const preview = feedback.preview(config, {
      character: "Zé Lança",
      appLanguage: "en",
    });
    expect(preview.log).toBe("[10:00] conta *** jogando com ***\n");
    expect(preview.app).toMatchObject({
      version: "0.1.0",
      appLanguage: "en",
      gameLanguage: "pt",
      league: "Standard",
      gameData: "1.0.0c",
    });
  });

  it("manda o rascunho no formato combinado e devolve o código", async () => {
    const { feedback, fetch } = make(() => json(201, { code: "OG-4F7K" }));
    const result = await feedback.send(config, SCREEN, {
      ...DRAFT,
      canPublish: true,
      log: "conta Fulano#1234",
    });
    expect(result).toEqual({ ok: true, code: "OG-4F7K" });
    const [, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(init.redirect).toBe("error");
    expect(JSON.parse(init.body as string)).toMatchObject({
      schema: 1,
      id: REPORT_ID,
      kind: "bug",
      canPublish: false,
      log: "conta ***",
      app: { version: "0.1.0" },
    });
  });

  it.each([
    [() => json(200, { code: "OG-4F7K" }), { ok: true, code: "OG-4F7K" }],
    [
      () => json(429, {}, { "Retry-After": "90" }),
      { ok: false, error: "busy", retryMinutes: 2 },
    ],
    [() => json(413, {}), { ok: false, error: "invalid" }],
    [() => json(500, {}), { ok: false, error: "server" }],
    // Uma página no lugar da resposta não vale como enviado.
    [() => new Response("<html>"), { ok: false, error: "server" }],
    [
      () => {
        throw new TypeError("sem rede");
      },
      { ok: false, error: "offline" },
    ],
  ])("entende cada resposta do site (%#)", async (respond, expected) => {
    const { feedback } = make(respond);
    expect(await feedback.send(config, SCREEN, DRAFT)).toEqual(expected);
  });

  it("sem endereço, nada sai do computador", async () => {
    const { feedback, fetch } = make(() => json(201, {}), "");
    expect(feedback.preview(config, SCREEN).ready).toBe(false);
    expect(await feedback.send(config, SCREEN, DRAFT)).toEqual({
      ok: false,
      error: "not-ready",
    });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("recusa rascunho sem texto, tipo ou id", () => {
    expect(readFeedbackDraft({ ...DRAFT, message: "oi" })).toBeNull();
    expect(readFeedbackDraft({ ...DRAFT, kind: "outro" })).toBeNull();
    expect(readFeedbackDraft({ ...DRAFT, id: "1" })).toBeNull();
    expect(readFeedbackDraft(null)).toBeNull();
  });

  it("um erro de tela repetido entra uma vez no log", () => {
    const { feedback, writeLog } = make(() => json(201, {}));
    feedback.clientError("quebrou");
    feedback.clientError("quebrou");
    feedback.clientError("outro");
    expect(writeLog.mock.calls.map(([message]) => message)).toEqual([
      "error [renderer] quebrou",
      "error [renderer] outro",
    ]);
  });
});
