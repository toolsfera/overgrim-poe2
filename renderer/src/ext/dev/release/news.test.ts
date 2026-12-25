import { createHash, createHmac } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { appNews, dataNews, NEWS_LIMITS, readNews, seal } from "./news.mjs";

const text = (value: string) => ({ pt: value, en: value });
const change = { type: "added", ...text("Skin nova") };
const file = { title: text("Skins"), changes: [change] };
const manifest = {
  game: "1.0.1",
  export: "1.0.1.2.2",
  builtAt: "2026-12-24T23:20:11.412Z",
  changes: [text("Tiers novos")],
};

describe("o que o site conta", () => {
  it("os arquivos de novidades estão no formato", () => {
    const folder = "src/ext/dev/release/news/";
    for (const name of readdirSync(folder))
      expect(() =>
        readNews(JSON.parse(readFileSync(folder + name, "utf8"))),
      ).not.toThrow();
  });
  it("recusa idioma faltando, tipo estranho e texto comprido", () => {
    for (const bad of [
      { ...file, title: { pt: "só um" } },
      { ...file, changes: [] },
      { ...file, changes: [{ ...change, type: "novo" }] },
      {
        ...file,
        changes: [{ ...change, pt: "x".repeat(NEWS_LIMITS.text + 1) }],
      },
      { ...file, changes: Array(NEWS_LIMITS.changes + 1).fill(change) },
    ])
      expect(() => readNews(bad)).toThrow();
  });
  it("versão do app e dados do jogo têm id próprio", () => {
    expect(appNews("0.2.0", "2026-12-30T10:00:00Z", file)).toMatchObject({
      id: "app-0.2.0",
      publishedAt: "2026-12-30T10:00:00Z",
    });
    expect(dataNews(manifest)).toMatchObject({
      id: "data-1.0.1.2.2",
      version: "1.0.1",
      publishedAt: "2026-12-24T23:20:11Z",
      changes: [{ type: "changed", pt: "Tiers novos" }],
    });
    expect(dataNews({ ...manifest, changes: [] })).toBeNull();
  });
});

describe("envelope", () => {
  const news = dataNews(manifest)!;
  const at = new Date("2026-12-25T00:00:00Z");
  it("o checksum é do conteúdo, e a assinatura cobre o envio", () => {
    const sent = seal(news, "segredo", at);
    expect(JSON.parse(sent.payload)).toEqual(news);
    expect(sent.checksum).toBe(
      createHash("sha256").update(sent.payload).digest("hex"),
    );
    expect(sent.signature).toBe(
      createHmac("sha256", "segredo")
        .update(`1.${sent.sentAt}.${sent.checksum}`)
        .digest("hex"),
    );
  });
  it("reenviar o mesmo conteúdo repete o checksum, não a assinatura", () => {
    const first = seal(news, "segredo", at);
    const later = seal(news, "segredo", new Date("2026-12-26T00:00:00Z"));
    expect(later.checksum).toBe(first.checksum);
    expect(later.signature).not.toBe(first.signature);
  });
});
