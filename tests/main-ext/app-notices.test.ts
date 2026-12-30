import { describe, expect, it } from "vitest";
import {
  APP_NOTICES_LIMITS,
  noticesFor,
  readAppNotices as readWith,
  type AppNotice,
} from "../../ipc/ext/app-notices";
import { APP_REPO_URL, APP_SITE_URL, PROJECT_URLS } from "../../ipc/ext/brand";
import { AppNoticeStore } from "../../main/src/ext/app-notices/store";

const readAppNotices = (raw: unknown) => readWith(raw, PROJECT_URLS);
const notice = (extra: Partial<AppNotice> = {}): AppNotice => ({
  id: "n1",
  level: "attention",
  title: { pt: "Trade instável", en: "Trade is unstable" },
  text: { pt: "Tente de novo mais tarde.", en: "Try again later." },
  url: "",
  since: "",
  until: "",
  expiresAt: "",
  ...extra,
});
const file = (...notices: unknown[]) => ({ schema: 1, notices });
const ids = (list: AppNotice[] | null) => list?.map(({ id }) => id);

describe("contrato dos avisos", () => {
  it("lê o que o painel publica", () => {
    expect(readAppNotices(file(notice()))).toEqual([notice()]);
  });

  it("outro formato não é lido", () => {
    expect(readAppNotices({ schema: 2, notices: [notice()] })).toBeNull();
    expect(readAppNotices(null)).toBeNull();
    expect(readAppNotices({ schema: 1 })).toBeNull();
  });

  it("aviso estragado sai sem levar os outros", () => {
    const bad = [
      notice({ id: "../x" }),
      notice({ level: "panic" as never }),
      notice({ since: "agora" }),
      notice({ expiresAt: "um dia" }),
      { ...notice(), text: { pt: "só um idioma" } },
    ];
    expect(ids(readAppNotices(file(...bad.slice(0, 4), notice())))).toEqual([
      "n1",
    ]);
    expect(readAppNotices(file(bad[4]))).toEqual([]);
  });

  it("link só para o site e o repositório do projeto", () => {
    const urls = [APP_SITE_URL, `${APP_REPO_URL}/issues/3`];

    for (const url of urls) {
      expect(readAppNotices(file(notice({ url })))).toHaveLength(1);
    }

    const outside = [
      "https://exemplo.com",
      `${APP_SITE_URL}.exemplo.com`,
      `${APP_REPO_URL}-falso`,
      "javascript:alert(1)",
      "http://overgrim.com",
    ];

    for (const url of outside) {
      expect(readAppNotices(file(notice({ url })))).toEqual([]);
    }
  });

  it("texto longo é cortado e a lista tem teto", () => {
    const long = "a".repeat(999);
    const many = Array.from({ length: 9 }, (_, i) =>
      notice({ id: `n${i}`, title: { pt: long, en: long } }),
    );
    const read = readAppNotices(file(...many))!;
    expect(read).toHaveLength(APP_NOTICES_LIMITS.notices);
    expect(read[0].title.pt).toHaveLength(APP_NOTICES_LIMITS.title);
  });

  it("vale para a versão certa e até vencer", () => {
    const list = [
      notice({ id: "velhas", until: "0.1.9" }),
      notice({ id: "novas", since: "0.2.0" }),
      notice({ id: "vencido", expiresAt: "2026-12-01T00:00:00Z" }),
      notice({ id: "todas", expiresAt: "2027-01-01T00:00:00Z" }),
    ];
    const now = Date.parse("2026-12-23T00:00:00Z");
    expect(ids(noticesFor(list, "0.1.0", now))).toEqual(["velhas", "todas"]);
    expect(ids(noticesFor(list, "0.10.0", now))).toEqual(["novas", "todas"]);
    expect(ids(noticesFor(list, "0.2.0-beta.1", now))).toContain("novas");
  });
});

describe("busca dos avisos", () => {
  function store(answer: () => Response, url: string | null = "https://x/n") {
    let now = 0;
    const asked: string[] = [];
    return {
      asked,
      wait: (ms: number) => (now += ms),
      notices: new AppNoticeStore({
        url,
        version: "0.1.0",
        now: () => now,
        fetch: (async (address: string) => {
          asked.push(address);
          return answer();
        }) as unknown as typeof fetch,
      }),
    };
  }

  const ok = () => Response.json(file(notice()));
  const HOUR = 60 * 60 * 1000;

  it("pergunta uma vez a cada três horas", async () => {
    const { notices, asked, wait } = store(ok);
    await Promise.all([notices.checkIfDue(), notices.checkIfDue()]);
    await notices.checkIfDue();
    expect(asked).toHaveLength(1);
    expect(ids(notices.current())).toEqual(["n1"]);
    wait(3 * HOUR);
    await notices.checkIfDue();
    expect(asked).toHaveLength(2);
  });

  it("falha mantém o que já tinha", async () => {
    let answer = ok;
    const { notices, wait } = store(() => answer());
    await notices.checkIfDue();

    for (const bad of [
      () => new Response("", { status: 404 }),
      () => new Response("não é json"),
      () => new Response("x".repeat(APP_NOTICES_LIMITS.bytes + 1)),
    ]) {
      answer = bad;
      wait(3 * HOUR);
      await notices.checkIfDue();
      expect(ids(notices.current())).toEqual(["n1"]);
    }
  });

  it("traz a versão do jogo que saiu, e ignora a que não dá para ler", async () => {
    for (const [game, read] of [
      ["1.0.1", "1.0.1"],
      ["<b>1</b>", null],
      [undefined, null],
    ]) {
      const { notices } = store(() => Response.json({ ...file(), game }));
      await notices.checkIfDue();
      expect(notices.latestGame()).toBe(read);
    }
  });

  it("em dev não pergunta nada", async () => {
    const { notices, asked } = store(ok, null);
    await notices.checkIfDue();
    expect(asked).toEqual([]);
    expect(notices.current()).toEqual([]);
  });
});
