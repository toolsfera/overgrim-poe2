import { parseAugments } from "../../core/crafting/augments";
import { err, ok, type Result } from "neverthrow";
import type { JsonReadError } from "../../core/shared/json-reader";
import { parseEssences } from "../../core/crafting/essences";
import { parseModTierData } from "../../core/crafting/mod-tiers";
import { parseOmenTranslations, parseOmens } from "../../core/crafting/omens";
import { parseSearchBlocks } from "../../core/search/search-blocks";
import { parseDataSources } from "../../core/about/sources";
import { parseBaseData } from "../../core/reference/bases";
import { parseCommunityCraftingBases } from "../../core/reference/crafting-bases";
import { parseUniqueMods } from "../../core/uniques/unique-mods";
import { parseGems } from "../../core/reference/gems";
import { parseLore } from "../../core/lore/lore";
import { parsePoe1Lore } from "../../core/lore/poe1";
import { parseCampaign } from "../../core/reference/areas";
import { parseMapNames } from "../../core/reference/map-names";
import { parseAtlasTree } from "../../core/endgame/atlas-tree";
import { parseEndgame, parseMechanics } from "../../core/endgame/endgame";
import { parseGuide } from "../../core/endgame/guide";
import { parsePassiveNotes } from "../../core/build-plan/passive-notes";
import { parseStash } from "../../core/reference/stash";
import { parsePassiveTree } from "../../core/build-plan/passive-tree";
import { parseAreaSights } from "../../core/reference/area-sights";
import { describe } from "./load-waystone-data";

const BASE = `${import.meta.env.BASE_URL}ext-data/`;

function loader<T>(
  file: string,
  parse: (json: string) => Result<T, JsonReadError>,
): () => Promise<Result<T, string>> {
  let cached: Promise<Result<T, string>> | undefined;
  return () => {
    cached ??= (async () => {
      try {
        const response = await fetch(BASE + file);

        if (!response.ok) {
          return err(`${file}: HTTP ${response.status}`);
        }

        const parsed = parse(await response.text());
        return parsed.isErr()
          ? err(describe(file, parsed.error))
          : ok(parsed.value);
      } catch (error) {
        return err(`${file}: ${(error as Error).message}`);
      }
    })();
    return cached;
  };
}

/**
 * Dados de crafting embutidos no app, carregados uma vez
 * (gerados por src/ext/dev/game-data/build-crafting-data.mjs).
 */
export const loadEssences = loader("crafting/essences.json", parseEssences);
export const loadModTiers = loader("crafting/mod-tiers.json", parseModTierData);
export const loadOmens = loader("crafting/omens.json", parseOmens);
export const loadAugments = loader("crafting/augments.json", parseAugments);
export const loadOmenTranslations = loader(
  "crafting/omens.pt.json",
  parseOmenTranslations,
);
export const loadSearchBlocks = loader("search/blocks.json", parseSearchBlocks);

/** Fontes de dados e regras do addon, mostradas no "Sobre" (revisar a cada patch). */
export const loadDataSources = loader("about/sources.json", parseDataSources);

/**
 * Dados de consulta (bases, gemas, áreas), gerados por
 * src/ext/dev/game-data/build-reference-data.mjs.
 */
export const loadBases = loader("reference/bases.json", parseBaseData);
export const loadCommunityCraftingBases = loader(
  "reference/crafting-bases.json",
  parseCommunityCraftingBases,
);
export const loadUniqueMods = loader(
  "reference/unique-mods.json",
  parseUniqueMods,
);
export const loadGems = loader("reference/gems.json", parseGems);
export const loadCampaign = loader("reference/areas.json", parseCampaign);
/** Guia do baú: preços da loja e organizações, escritos à mão (rever a cada patch). */
export const loadStash = loader("reference/stash.json", parseStash);
/** Nomes dos mapas do Atlas (build-map-names.mjs). */
export const loadMapNames = loader("reference/map-names.json", parseMapNames);
/** Gerado por src/ext/dev/game-data/build-area-sights.mjs. */
export const loadAreaSights = loader(
  "reference/area-sights.json",
  parseAreaSights,
);
/** Fim de jogo e mecânicas da liga, escritos à mão: rever a cada versão (`patch` no arquivo). */
export const loadEndgame = loader("endgame/endgame.json", parseEndgame);
export const loadMechanics = loader("endgame/mechanics.json", parseMechanics);
/** A ordem do que fazer e a rota das passivas do Atlas, escritas à mão. */
export const loadEndgameGuide = loader("endgame/guide.json", parseGuide);
/** Gerado por src/ext/dev/game-data/build-atlas-tree.mjs. */
export const loadAtlasTree = loader("endgame/atlas-tree.json", parseAtlasTree);
/** Figura e texto das notáveis de ascendência (build-passive-notes.mjs). */
export const loadPassiveNotes = loader(
  "reference/passive-notes.json",
  parsePassiveNotes,
);
/** Gerado por src/ext/dev/game-data/build-passives.mjs. */
export const loadPassiveTree = loader(
  "reference/passives.json",
  parsePassiveTree,
);
export const loadLore = loader("lore/lore.json", parseLore);
/** O primeiro jogo, para quem não jogou. */
export const loadPoe1Lore = loader("lore/poe1.json", parsePoe1Lore);
