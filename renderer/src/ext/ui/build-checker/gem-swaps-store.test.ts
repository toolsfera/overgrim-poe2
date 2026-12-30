import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { nextTick, ref } from "vue";

import type { BuildAnalysis } from "../../core/build-checker/analyze-build";
import { UNDO_MS } from "../toast/toast-store";
import { doneSwapsOf, isSwapPending, toggleSwap } from "./gem-swaps-store";
import { selectedBuild, selectedBuildKey } from "./selected-build";

vi.mock("../../adapters/host/tool-storage", () => ({
  useToolStorage: (_: string, initial: unknown) => ref(initial),
}));

const mark = { skill: "Raise Zombie", take: "Magnified Area I" };
const other = { skill: "Unearth", take: "Rapid Attacks I" };

beforeEach(() => {
  vi.useFakeTimers();
  selectedBuild.value = {
    swaps: [],
    pobSkills: [],
    character: {},
  } as unknown as BuildAnalysis;
  selectedBuildKey.value = "pob:a.xml";
});
afterEach(() => vi.useRealTimers());

it("a troca marcada espera 5 segundos, e outro clique desfaz", async () => {
  toggleSwap(mark);
  expect(isSwapPending(mark)).toBe(true);
  expect(doneSwapsOf("pob:a.xml")).toEqual([]);
  toggleSwap(mark);
  vi.advanceTimersByTime(UNDO_MS);
  await nextTick();
  expect(isSwapPending(mark)).toBe(false);
  expect(doneSwapsOf("pob:a.xml")).toEqual([]);
});

it("cada uma tem o seu tempo; sem desfazer, sai da lista", () => {
  toggleSwap(mark);
  vi.advanceTimersByTime(UNDO_MS - 1000);
  toggleSwap(other);
  vi.advanceTimersByTime(1000);
  expect(isSwapPending(other)).toBe(true);
  expect(doneSwapsOf("pob:a.xml").map((swap) => swap.skill)).toEqual([
    mark.skill,
  ]);
});

it("trocar de build antes do tempo não marca na outra", () => {
  selectedBuildKey.value = "pob:b.xml";
  toggleSwap(mark);
  selectedBuildKey.value = "pob:c.xml";
  vi.advanceTimersByTime(UNDO_MS);
  expect(doneSwapsOf("pob:b.xml")).toEqual([]);
  expect(doneSwapsOf("pob:c.xml")).toEqual([]);
});
