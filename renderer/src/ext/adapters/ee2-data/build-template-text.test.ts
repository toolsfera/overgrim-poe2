import { expect, it } from "vitest";
import { setupTests } from "@specs/vitest.setup";
import { init } from "@/assets/data";
import { parseBuildTemplates } from "../../core/build-plan/build-templates";
import { pseudoKind } from "../../core/build-plan/slot-priorities";
import { readPublicFile } from "../../test-support/fixtures";
import { translateStatLine } from "./crafting-text";

it("todo mod dos modelos de build aparece em português", async () => {
  setupTests();
  await init("pt");
  const templates = parseBuildTemplates(
    readPublicFile("ext-data/build-checker/templates.json"),
  )._unsafeUnwrap();
  const mods = templates
    .flatMap((template) => Object.values(template.slots).flat())
    .filter((priority) => !pseudoKind(priority))
    .map((priority) => priority.text);
  const missing = [...new Set(mods)].filter(
    (text) => !translateStatLine(text.replace(/#/g, "999")),
  );
  expect(missing).toEqual([]);
});
