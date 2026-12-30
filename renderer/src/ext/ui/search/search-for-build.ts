import { resolveStatText } from "../../adapters/ee2-data/stat-index";
import { loadSearchBlocks } from "../../adapters/ext-data/load-crafting-data";
import { pasteInGameSearch } from "../../adapters/host/game-search";
import { buildItemSearch } from "../../core/search/build-search";
import { selectedBuild } from "../build-checker/selected-build";
import { showToast } from "../toast/toast-store";

/** Escreve na busca aberta no jogo os mods que o guia pede, para acender o que presta. */
export async function searchForBuild(
  t: (key: string) => string,
): Promise<void> {
  const build = selectedBuild.value;
  const blocks = (await loadSearchBlocks()).unwrapOr(undefined);
  const text =
    build?.slots && blocks
      ? buildItemSearch({
          slots: build.slots,
          level: build.character.level,
          goodValues: new Map(
            blocks.vendor.map((block) => [block.ref, block.min]),
          ),
          resolve: resolveStatText,
          maxLength: blocks.maxLength,
        })
      : "";

  if (text) {
    pasteInGameSearch(text);
  } else {
    showToast({ severity: "info", summary: t("build_search.no_guide") });
  }
}
