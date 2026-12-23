import fs from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";

// Numa instalação nova, a config cria um widget de cada tipo "single" pelo
// `initInstance`. Um tipo sem ele não nasce: só vale para os que existem apenas
// por causa de configs antigas.
const LEGACY = ["WidgetCraftingBench.vue"];

it('todo widget "single" sabe se criar numa instalação nova', () => {
  const src = path.resolve(__dirname, "../..");
  const missing = fs
    .readdirSync(src, { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".vue"))
    .filter((file) => {
      const code = fs.readFileSync(path.join(src, file), "utf8");
      return /instances: "single"/.test(code) && !/\binitInstance\b/.test(code);
    })
    .map((file) => path.basename(file));
  expect(missing).toEqual(LEGACY);
});
