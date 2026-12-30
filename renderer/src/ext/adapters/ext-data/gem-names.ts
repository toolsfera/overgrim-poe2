import { setGemNames } from "../../core/build-checker/gem-names";
import { setGemDescriptions, setLocalGemNames } from "../ee2-data/gem-text";

type Names = Record<string, string>;

async function table(url: string): Promise<Names> {
  try {
    const res = await fetch(url);
    return res.ok ? ((await res.json()) as Names) : {};
  } catch (error) {
    console.warn("gem names", error);
    return {};
  }
}

/** Tabelas de `build-gem-names.mjs` e `build-gem-details.mjs` (dev/game-data); sem elas valem o id e os dados do EE2. */
export async function loadGemNames(
  baseUrl: string,
  language: string,
): Promise<void> {
  const folder = `${baseUrl}ext-data/reference/`;
  const [names, local, descriptions] = await Promise.all([
    table(`${folder}gem-names.json`),
    language === "pt" ? table(`${folder}gem-names.pt.json`) : {},
    language === "pt" ? table(`${folder}gem-descriptions.pt.json`) : {},
  ]);
  setGemNames(names);
  setLocalGemNames(local);
  setGemDescriptions(descriptions);
}
