import { readdirSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { en } from "./en";
import { pt } from "./pt";

const text = "src/ext/ui";
const valueOf = (messages: object, key: string) =>
  key
    .split(".")
    .reduce<unknown>(
      (node, part) => (node as Record<string, unknown> | undefined)?.[part],
      messages,
    );

it("todo texto pedido pelas telas existe nos dois idiomas", () => {
  const missing: string[] = [];

  for (const file of readdirSync(text, { recursive: true }) as string[]) {
    if (!/\.(vue|ts)$/.test(file) || file.endsWith(".test.ts")) {
      continue;
    }

    const source = readFileSync(`${text}/${file}`, "utf8");

    for (const [, key] of source.matchAll(
      /\bt\(\s*["']([a-z]\w*(?:\.[\w-]+)+)["']/g,
    )) {
      if ([pt, en].some((messages) => valueOf(messages, key) === undefined)) {
        missing.push(`${file}: ${key}`);
      }
    }
  }

  expect(missing).toEqual([]);
});
