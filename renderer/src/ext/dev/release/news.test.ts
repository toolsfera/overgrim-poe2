import { createHash, createHmac } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  appNews,
  dataNews,
  missingNews,
  NEWS_LIMITS,
  previewNews,
  readNews,
  seal,
} from "./news.mjs";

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

    for (const name of readdirSync(folder)) {
      expect(() =>
        readNews(JSON.parse(readFileSync(folder + name, "utf8"))),
      ).not.toThrow();
    }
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
    ]) {
      expect(() => readNews(bad)).toThrow();
    }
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

describe("prévia da próxima versão", () => {
  const next = { title: text("Baú"), changes: [{ ...change, ...text("Baú") }] };
  const entry = { version: "0.1.0", date: "2026-12-26T10:00:00Z" };
  it("junta a versão que nunca saiu com o que veio depois", () => {
    expect(
      previewNews({ ...entry, released: false }, file, next),
    ).toMatchObject({
      id: "app-next",
      preview: true,
      title: text("Skins"),
      changes: [{ pt: "Skin nova" }, { pt: "Baú" }],
    });
  });
  it("depois de publicada, conta só o que veio depois", () => {
    const released = { ...entry, released: true };
    expect(previewNews(released, file, next)?.changes).toHaveLength(1);
    expect(previewNews(released, file, null)).toBeNull();
  });
  it("cobra a novidade quando o jogador vê a mudança", () => {
    const screen = "renderer/src/ext/ui/dock/Dock.vue";
    const told = "renderer/src/ext/dev/release/news/next.json";
    expect(missingNews([screen], "Aba nova")).toBe(true);
    expect(missingNews([screen, told], "Aba nova")).toBe(false);
    expect(missingNews([screen], "Arruma\n\nNovidade: nenhuma")).toBe(false);
    expect(
      missingNews(
        [
          "docs/dev/FLUXO.md",
          told.replace("news/next.json", "news.mjs"),
          "renderer/src/a.test.ts",
        ],
        "",
      ),
    ).toBe(false);
  });
});

describe("envelope", () => {
  const news = dataNews(manifest)!;
  const date = new Date("2026-12-25T00:00:00Z");
  it("o checksum é do conteúdo, e a assinatura cobre o envio", () => {
    const sent = seal(news, "segredo", date);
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
    const first = seal(news, "segredo", date);
    const later = seal(news, "segredo", new Date("2026-12-26T00:00:00Z"));
    expect(later.checksum).toBe(first.checksum);
    expect(later.signature).not.toBe(first.signature);
  });
});
