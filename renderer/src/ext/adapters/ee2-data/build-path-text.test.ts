import { expect, it } from "vitest";
import { setupTests } from "@specs/vitest.setup";
import { init } from "@/assets/data";
import { parseBuildPaths } from "../../core/build-plan/build-paths";
import { readPublicFile } from "../../test-support/fixtures";
import { translateStatLines } from "./crafting-text";

/** Palavra que a pessoa digita na busca da árvore do jogo (BuildPathPassives.vue). */
const TERMS: Record<string, RegExp> = {
  minions: /lacaio/i,
  lightning: /elétric/i,
  fire: /fogo/i,
  cold: /frio/i,
  chaos: /caos/i,
  bow: /projét/i,
  melee: /corpo a corpo/i,
  crit: /crítico/i,
};

it("a palavra da busca aparece nos notáveis de cada tipo, em português", async () => {
  setupTests();
  await init("pt");
  const paths = parseBuildPaths(
    readPublicFile("ext-data/build-checker/paths.json"),
  )._unsafeUnwrap();
  const found = Object.entries(paths).map(([id, { passives }]) => {
    const texts = Object.values(passives)
      .flat()
      .map((node) =>
        translateStatLines(node.stats)
          .map((line) => line.text)
          .join("\n"),
      );
    return [id, texts.filter((text) => TERMS[id].test(text)).length] as const;
  });
  expect(found.filter(([, hits]) => !hits)).toEqual([]);
});
