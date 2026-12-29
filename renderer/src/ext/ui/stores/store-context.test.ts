import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { effectScope, nextTick, reactive, type EffectScope } from "vue";
import { selectedBuildKey } from "../build-checker/selected-build";
import { basesState } from "../reference/bases-store";
import { gemsState } from "../reference/gems-store";
import { campaignLive } from "../reference/campaign-live";
import { tradeTarget } from "../trade/trade-store";
import { resetExtStores } from "./define-ext-store";
import { watchStoreContext } from "./store-context";

const config = vi.hoisted(() => ({ current: { leagueId: "Runes of Aldur" } }));
vi.mock("@/web/Config", () => ({ AppConfig: () => config.current }));

let scope: EffectScope;
beforeEach(() => {
  resetExtStores("all");
  config.current = reactive({ leagueId: "Runes of Aldur" });
  selectedBuildKey.value = "pob:a.xml";
  campaignLive.charName = "Exile";
  scope = effectScope();
  scope.run(watchStoreContext);
});
afterEach(() => {
  scope.stop();
  selectedBuildKey.value = "";
  campaignLive.charName = "";
});

function useScreens() {
  basesState.itemClass = "Boots";
  gemsState.supportsFor = "Raging Spirits";
  tradeTarget.value = { kind: "item", ref: "Divine Orb" };
}

it("trocar de build zera o que era dela e mantém o resto", async () => {
  useScreens();
  selectedBuildKey.value = "pob:b.xml";
  await nextTick();
  expect(basesState.itemClass).toBe("Body Armour");
  expect(gemsState.supportsFor).toBeNull();
  expect(tradeTarget.value).toBeDefined();
});

it("reler a mesma build não perde nada", async () => {
  useScreens();
  selectedBuildKey.value = "";
  await nextTick();
  selectedBuildKey.value = "pob:a.xml";
  await nextTick();
  expect(basesState.itemClass).toBe("Boots");
});

it("a primeira build da sessão não conta como troca", async () => {
  scope.stop();
  selectedBuildKey.value = "";
  scope = effectScope();
  scope.run(watchStoreContext);
  useScreens();
  selectedBuildKey.value = "pob:a.xml";
  await nextTick();
  expect(basesState.itemClass).toBe("Boots");
});

it("trocar de liga fecha a compra aberta, que era de outro mercado", async () => {
  useScreens();
  config.current.leagueId = "Standard";
  await nextTick();
  expect(tradeTarget.value).toBeUndefined();
  expect(basesState.itemClass).toBe("Boots");
});
