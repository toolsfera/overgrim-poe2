import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseDataSources } from "./sources";

const FILE = new URL(
  "../../../../public/ext-data/about/sources.json",
  import.meta.url,
);

describe("fontes do addon", () => {
  it("o JSON empacotado é lido inteiro, com textos em pt e en", () => {
    const result = parseDataSources(readFileSync(FILE, "utf8"));
    expect(result.isOk()).toBe(true);
    const data = result._unsafeUnwrap();
    expect(data.sources.length).toBeGreaterThanOrEqual(5);

    for (const source of data.sources) {
      expect(source.feeds.pt).toBeTruthy();
      expect(source.url.startsWith("https://")).toBe(true);
    }

    expect(new Set(data.sources.map((source) => source.id)).size).toBe(
      data.sources.length,
    );
  });

  it("recusa link sem https e data fora do formato", () => {
    const base = {
      reviewedAt: "2026-12-18",
      sources: [{ id: "a", name: "A", url: "http://x", feeds: { en: "x" } }],
    };
    const bad = parseDataSources(JSON.stringify(base));
    expect(bad.isErr() && bad.error).toMatchObject({
      path: "$.sources[0].url",
    });
    const date = parseDataSources(
      JSON.stringify({ ...base, reviewedAt: "ontem", sources: [] }),
    );
    expect(date.isErr()).toBe(true);
  });
});
