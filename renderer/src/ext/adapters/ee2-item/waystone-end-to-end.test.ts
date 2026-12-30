import { setupTests } from "@specs/vitest.setup";
import { init } from "@/assets/data";
import { parseClipboard } from "@/parser";
import { evaluateWaystone } from "../../core/waystone/evaluate-waystone";
import {
  parseWaystonePreset,
  parseWaystoneWeights,
} from "../../core/waystone/parse-waystone-data";
import { readFixture, readPublicFile } from "../../test-support/fixtures";
import { waystoneInputFromItem } from "./waystone-input";

/** Do texto copiado no jogo até o veredito, com os presets padrão do app. */
const preset = (id: string) =>
  parseWaystonePreset(
    readPublicFile(`ext-data/waystone/presets/${id}.json`),
  )._unsafeUnwrap();
const weights = parseWaystoneWeights(
  readPublicFile("ext-data/waystone/weights.json"),
)._unsafeUnwrap();

const evaluate = (file: string, presetIds: string[]) =>
  evaluateWaystone(
    waystoneInputFromItem(
      parseClipboard(readFixture(`items/en/waystones/${file}`))._unsafeUnwrap(),
    ),
    { presets: presetIds.map(preset), overrides: [], weights },
  );

describe("waystone ponta a ponta", () => {
  beforeAll(async () => {
    setupTests();
    await init("en");
  });

  it("tier 14 com crit e projéteis: minion vê mais perigo que caster", () => {
    const minion = evaluate("rare-tier14-crit-projectiles.txt", [
      "base",
      "damage-minion",
      "defense-es",
    ]);
    const caster = evaluate("rare-tier14-crit-projectiles.txt", [
      "base",
      "damage-caster",
      "defense-es",
    ]);
    expect(minion.danger.hits.map((hit) => hit.statRef)).toContain(
      "Monsters fire # additional Projectiles",
    );
    expect(minion.danger.score).toBeGreaterThan(caster.danger.score);
    expect(minion.value.score).toBe(caster.value.score);
  });

  it("tier 16 com efetividade 45%: ataque físico é 'pular' pelos armoured", () => {
    const result = evaluate("rare-tier16-all-properties.txt", [
      "base",
      "damage-attack",
      "defense-life",
    ]);
    expect(result.danger.hits.map((hit) => hit.statRef)).toEqual(
      expect.arrayContaining([
        "Monsters are Armoured",
        "Players are periodically Cursed with Temporal Chains",
        "Players gain #% reduced Flask Charges",
      ]),
    );
    expect(result.verdict).not.toBe("run");
  });
});
