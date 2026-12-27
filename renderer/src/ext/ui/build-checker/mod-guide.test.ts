import { beforeEach, expect, it, vi } from "vitest";
import { ItemCategory } from "@/parser";
import { readFixture, readPublicFile } from "../../test-support/fixtures";
import { readAddonSettings } from "../../core/settings/addon-settings";
import type { BuildAnalysis } from "../../core/build-checker/analyze-build";
import { parseBuildPlan } from "../../core/build-plan/parse-build-plan";

const config = vi.hoisted(() => ({ value: {} as Record<string, unknown> }));
vi.mock("@/web/Config", () => ({ AppConfig: () => config.value }));
vi.mock("../i18n", () => ({
  useExtI18n: () => ({ t: (key: string) => key, locale: { value: "pt" } }),
}));
vi.stubGlobal("fetch", () =>
  Promise.resolve(
    new Response(readPublicFile("ext-data/build-checker/templates.json")),
  ),
);

const { useModGuide } = await import("./mod-guide");
const { selectedBuild, selectedPlan } = await import("./selected-build");
const plan = parseBuildPlan(
  readFixture("build-plans/synthetic-minions.build.json"),
)._unsafeUnwrap();

beforeEach(() => {
  config.value = {};
  selectedBuild.value = null;
  selectedPlan.value = null;
});

it("a build vale mais que o guia, e o guia mais que o modelo", async () => {
  const { guide, options, pickTemplate } = useModGuide(
    () => ItemCategory.Helmet,
  );
  await vi.waitFor(() => expect(options.value.length).toBeGreaterThan(0));
  expect(guide.value).toBeUndefined();

  pickTemplate("minions");
  const again = useModGuide(() => ItemCategory.Helmet);
  expect(again.guide.value).toMatchObject({
    kind: "template",
    name: "Lacaios",
  });
  expect(again.guide.value?.priorities[0].template).toBe(
    "# to Level of all Minion Skills",
  );
  // O que a pessoa escolheu sobrevive a salvar e ler a config de novo.
  const saved = JSON.parse(JSON.stringify(config.value)) as { ext: unknown };
  expect(readAddonSettings(saved.ext).buildChecker.template).toBe("minions");

  selectedPlan.value = plan;
  expect(useModGuide(() => ItemCategory.Helmet).guide.value?.kind).toBe("plan");

  selectedBuild.value = {} as BuildAnalysis;
  expect(useModGuide(() => ItemCategory.Helmet).guide.value).toBeUndefined();
});
