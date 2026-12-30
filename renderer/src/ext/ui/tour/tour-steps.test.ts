import { expect, it } from "vitest";
import { en } from "../i18n/en";
import { pt } from "../i18n/pt";
import { DOCKABLE_TYPES } from "../dock/dock-store";
import { TOUR_CHAPTERS, TOUR_STEPS } from "./tour-steps";

it("todo passo tem texto nos dois idiomas, e nenhum texto sobra", () => {
  const ids = TOUR_STEPS.map((step) => step.id).sort();
  expect(Object.keys(pt.tour.step).sort()).toEqual(ids);
  expect(Object.keys(en.tour.step).sort()).toEqual(ids);
});

it("cada etapa tem um desenho na paginação e está junto das do mesmo assunto", () => {
  for (const step of TOUR_STEPS) {
    expect(step.icon ?? step.art ?? step.opens, step.id).toBeTruthy();
  }

  const order = TOUR_STEPS.map(({ chapter }) => TOUR_CHAPTERS.indexOf(chapter));
  expect(order).toEqual([...order].sort((left, right) => left - right));
});

it("toda janela grande tem a sua etapa", () => {
  const opened = TOUR_STEPS.flatMap(({ opens }) => opens ?? []);
  expect(new Set(opened)).toEqual(DOCKABLE_TYPES);
});

it("o tour que abre sozinho cabe em um minuto e termina na despedida", () => {
  const core = TOUR_STEPS.filter((step) => step.core).map(({ id }) => id);
  expect(core.length).toBeLessThanOrEqual(8);
  expect([core[0], core.at(-1)]).toEqual(["welcome", "done"]);
});
