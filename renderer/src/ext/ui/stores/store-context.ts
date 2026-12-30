import { watch } from "vue";
import { AppConfig } from "../../adapters/ee2/config";
import { selectedBuildKey } from "../build-checker/selected-build";
import { campaignLive } from "../reference/campaign-live";
import { resetExtStores, type ExtStoreScope } from "./define-ext-store";

/**
 * Trocou de personagem, liga ou build: o estado temporário do anterior sai, até das janelas
 * fechadas. O vazio não conta como troca: é a build sendo relida ou o log que ainda não disse o nome.
 */
export function watchStoreContext(): void {
  watchChange("character", () => campaignLive.charName);
  watchChange("league", () => AppConfig().leagueId);
  watchChange("build", () => selectedBuildKey.value);
}

function watchChange(
  scope: ExtStoreScope,
  current: () => string | undefined,
): void {
  let known = current();

  watch(current, (value) => {
    if (!value || value === known) {
      return;
    }

    const changed = Boolean(known);
    known = value;

    if (changed) {
      resetExtStores(scope);
    }
  });
}
