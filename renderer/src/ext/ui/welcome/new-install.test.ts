import fs from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";
import { DEFAULT_SKIN_ID } from "@ipc/ext/skins";

/** O que a pessoa vê ao abrir o app pela primeira vez. */
it("começa com a skin da marca, o menu inteiro e nada em inglês ou do PoE1", () => {
  const web = path.resolve(__dirname, "../../../web");
  const read = (file: string) => fs.readFileSync(path.join(web, file), "utf8");
  expect(DEFAULT_SKIN_ID).toBe("overgrim");
  expect(read("overlay/WidgetMenu.vue")).toMatch(/^\s*alwaysShow: true,/m);

  for (const file of [
    "stash-search/WidgetStashSearch.vue",
    "overlay/WidgetImageStrip.vue",
  ]) {
    expect(read(file)).not.toContain("defaultInstances");
  }
});
