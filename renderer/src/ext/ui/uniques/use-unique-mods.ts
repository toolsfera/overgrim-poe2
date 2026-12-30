import { ref } from "vue";
import type {
  UniqueModLine as ModLineData,
  UniqueMods,
} from "../../core/uniques/unique-mods";
import { loadUniqueMods } from "../../adapters/ext-data/load-crafting-data";
import { tierModText } from "../../adapters/ee2-data/crafting-text";
import type { UniqueModLineView } from "./UniqueModLine.vue";

/** Busca sem acento e sem caixa: "eter" acha "Éter". */
export function fold(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

/** Os mods de cada único, prontos para a ficha e para a busca. */
export function useUniqueMods() {
  // Mods de cada único (PoB); sem o arquivo, o ranking segue sem eles.
  const uniqueMods = ref<Map<string, UniqueMods>>(new Map());
  loadUniqueMods()
    .then((result) => result.map((entries) => (uniqueMods.value = entries)))
    .catch(() => undefined);
  const modView = (line: ModLineData): UniqueModLineView => ({
    ...tierModText(line.text),
    variant: line.variant,
  });
  const modsCache = new Map<string, ReturnType<typeof viewMods>>();

  function viewMods(uniqueMods: UniqueMods) {
    const implicits = uniqueMods.implicits.map(modView);
    // Linhas que só valem numa das escolhas do item vão para um bloco à parte.
    const mods = uniqueMods.mods.filter((mod) => !mod.variant).map(modView);
    const variants = uniqueMods.mods
      .filter((mod) => mod.variant)
      .map((mod) => {
        const view = modView(mod);
        // "Legacy of Ruby (Legacy of Ruby)": o nome da variante repete a linha.
        return mod.variant === mod.text ? { ...view, variant: null } : view;
      });
    const all = [...uniqueMods.implicits, ...uniqueMods.mods].map(
      (implicit) => implicit.text,
    );
    return {
      implicits,
      mods,
      variants,
      league: uniqueMods.league,
      source: uniqueMods.source,
      haystack: fold(
        [
          ...all,
          ...implicits.map((implicit) => implicit.text),
          ...mods.map((mod) => mod.text),
        ].join("\n"),
      ),
    };
  }

  function modsOf(name: string) {
    const unit = uniqueMods.value.get(name);

    if (!unit) {
      return undefined;
    }

    let view = modsCache.get(name);

    if (!view) {
      view = viewMods(unit);
      modsCache.set(name, view);
    }

    return view;
  }

  return { uniqueMods, modsOf };
}
