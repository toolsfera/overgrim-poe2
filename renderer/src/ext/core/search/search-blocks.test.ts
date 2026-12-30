import { describe, expect, it } from "vitest";
import { parseSearchBlocks } from "./search-blocks";

describe("blocos da busca do jogo", () => {
  it("o JSON empacotado é lido inteiro", async () => {
    const { readFile } = await import("node:fs/promises");
    const json = await readFile(
      new URL(
        "../../../../public/ext-data/search/blocks.json",
        import.meta.url,
      ),
      "utf8",
    );
    const parsed = parseSearchBlocks(json)._unsafeUnwrap();
    expect(parsed.maxLength).toBe(250);
    expect(parsed.waystone.baseName).toContain("#");
    expect(parsed.vendor.length).toBeGreaterThan(10);
    expect(new Set(parsed.vendor.map((block) => block.id)).size).toBe(
      parsed.vendor.length,
    );
  });
});
